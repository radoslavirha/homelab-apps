import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { ServiceUnavailable } from '@tsed/exceptions';
import { z } from 'zod';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import type { KnowledgeBaseLayoutKind } from '../models/config/KnowledgeBaseLayoutKind.enum.js';
import { KnowledgeBaseSource } from '../models/config/KnowledgeBaseSource.enum.js';
import { type KnowledgeBaseSettings, KnowledgeBaseSettingsSchema } from '../models/config/KnowledgeBaseSettings.js';
import { LayoutRules } from '../rules/LayoutRules.js';
import { InvalidSettingsError } from '../sources/InvalidSettingsError.js';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { SourceSettings } from '../sources/SourceSettings.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { FrontmatterService } from './FrontmatterService.js';

/** The revision requests go by and the settings there. */
export interface RevisionSettings {
    readonly revision: string;
    readonly settings: KnowledgeBaseSettings;
}

/** The settings of one knowledge base at one revision, resolved or being resolved. */
interface CachedSettings {
    readonly revision: string;
    readonly settings: Promise<KnowledgeBaseSettings>;
}

/**
 * Resolves the settings of a knowledge base at a revision: what its source declares wins, the API
 * config is the fallback, then the defaults.
 *
 * A revision never changes, so it is resolved once and the last one is kept per knowledge base;
 * invalid settings are kept too. A failed read of the source is not: the next call reads again.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseSettingsService {
    private readonly cache = new Map<string, CachedSettings>();
    private readonly log: BaseLogger;

    public constructor(
        private readonly sources: SourceAdapterFactory,
        private readonly knowledgeBases: KnowledgeBaseRepository,
        private readonly frontmatter: FrontmatterService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KB_SETTINGS');
    }

    /**
     * The settings requests go by: at the indexed revision (the stored cursor), before the first
     * index run at the source's head. `503` when they cannot be resolved.
     */
    public async require(kb: KnowledgeBaseConfig): Promise<KnowledgeBaseSettings> {
        return (await this.current(kb)).settings;
    }

    /** As {@link require}, with the revision the settings are of, for a caller that reads the source there. */
    public async current(kb: KnowledgeBaseConfig): Promise<RevisionSettings> {
        const cursor = await this.knowledgeBases.getCursor(kb.id);

        try {
            const revision = cursor ?? await this.sources.get(kb).head?.();

            if (CommonUtils.notUndefined(revision)) {
                return { revision, settings: await this.at(kb, revision) };
            }
        } catch {
            throw new ServiceUnavailable(`Knowledge base ${kb.id} is not served: its settings could not be resolved.`);
        }

        throw new ServiceUnavailable(`Knowledge base ${kb.id} is not served: its source reports no revision.`);
    }

    /** As {@link require}, for a caller that goes on without them: `null` where that is a `503`. */
    public async find(kb: KnowledgeBaseConfig): Promise<KnowledgeBaseSettings | null> {
        try {
            return await this.require(kb);
        } catch (error) {
            if (error instanceof ServiceUnavailable) {
                return null;
            }

            throw error;
        }
    }

    /** Those of `knowledgeBases` whose settings {@link require} resolves; the first refusal when none does. */
    public async served(knowledgeBases: readonly KnowledgeBaseConfig[]): Promise<KnowledgeBaseConfig[]> {
        const results = await Promise.allSettled(knowledgeBases.map((kb) => this.require(kb)));
        const served = knowledgeBases.filter((_kb, index) => results[index].status === 'fulfilled');
        const refused = results.find((result) => result.status === 'rejected');

        if (CommonUtils.isEmpty(served) && CommonUtils.notUndefined(refused)) {
            throw refused.reason;
        }

        return served;
    }

    /**
     * The settings at `revision`. Rejects with `InvalidSettingsError` when they cannot be used, and
     * with the source's own error when it cannot be read. `signal` cancels the read.
     */
    public at(kb: KnowledgeBaseConfig, revision: string, signal?: AbortSignal): Promise<KnowledgeBaseSettings> {
        const cached = this.cache.get(kb.id);

        if (CommonUtils.notUndefined(cached) && cached.revision === revision) {
            return cached.settings;
        }

        const settings = this.resolve(kb, revision, signal).catch((error: unknown) => {
            this.failed(kb, revision, error);

            throw error;
        });

        this.cache.set(kb.id, { revision, settings });

        return settings;
    }

    private failed(kb: KnowledgeBaseConfig, revision: string, error: unknown): void {
        const invalid = error instanceof InvalidSettingsError;

        if (!invalid && this.cache.get(kb.id)?.revision === revision) {
            this.cache.delete(kb.id);
        }

        this.log.warn(invalid ? 'Knowledge base settings are invalid.' : 'Knowledge base settings could not be read.', {
            event: invalid ? 'KB_SETTINGS_INVALID' : 'KB_SETTINGS_UNREADABLE',
            knowledgeBase: kb.id,
            revision,
            error: error instanceof Error ? error.message : String(error)
        });
    }

    private async resolve(kb: KnowledgeBaseConfig, revision: string, signal?: AbortSignal): Promise<KnowledgeBaseSettings> {
        const source = this.sources.get(kb);
        const declared: SourceSettings = await source.settings?.(revision, signal) ?? {};
        const configured = this.configured(kb);
        const merged = KnowledgeBaseSettingsSchema.safeParse({
            contentType: declared.contentType ?? kb.contentType,
            conventionsPath: declared.conventionsPath ?? kb.conventionsPath,
            skillsPath: declared.skillsPath ?? kb.skillsPath,
            contentRoot: declared.contentRoot ?? configured.contentRoot,
            mirrorRoot: declared.mirrorRoot ?? configured.mirrorRoot,
            exclude: declared.exclude ?? configured.exclude,
            extensions: declared.extensions ?? configured.extensions,
            linksExclude: declared.linksExclude ?? kb.links.exclude,
            impactKeys: declared.impactKeys
        });

        if (!merged.success) {
            throw new InvalidSettingsError(z.prettifyError(merged.error).replaceAll('\n', ' '));
        }

        const layout = CommonUtils.isUndefined(declared.layout)
            ? kb.layout
            : await this.layout(kb, declared.layout, source, merged.data.contentRoot, revision, signal);

        return { ...merged.data, layout };
    }

    /** The settings only a source of this kind has, as the API config holds them. */
    private configured(kb: KnowledgeBaseConfig): SourceSettings {
        switch (kb.source) {
            case KnowledgeBaseSource.Git:
                return kb.git;
        }
    }

    /** The rule set of the declared kind at the version the content names; the newest for one not known. */
    private async layout(
        kb: KnowledgeBaseConfig,
        kind: KnowledgeBaseLayoutKind,
        source: SourceAdapter,
        contentRoot: string,
        revision: string,
        signal?: AbortSignal
    ): Promise<KnowledgeBaseLayout> {
        const index = await source.file?.(`${contentRoot}index.md`, revision, signal) ?? null;
        const declared = CommonUtils.isNull(index) ? undefined : this.frontmatter.parse(index.content).data['okf_version'];
        const version = CommonUtils.isNil(declared) ? undefined : String(declared);
        const known = LayoutRules.versioned(kind, version);

        if (CommonUtils.notUndefined(known)) {
            return known;
        }

        const newest = LayoutRules.newest(kind);

        this.log.warn('Layout version is not known; the newest rules apply.', {
            event: 'KB_LAYOUT_VERSION_UNKNOWN',
            knowledgeBase: kb.id,
            revision,
            layout: kind,
            version: version ?? null,
            applied: newest
        });

        return newest;
    }
}
