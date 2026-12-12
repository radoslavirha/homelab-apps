import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { ServiceUnavailable } from '@tsed/exceptions';
import { parse } from 'yaml';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KB_YAML_PATH, KbYamlSchema } from '../rules/KbYamlSchema.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';

/** The id one knowledge base declares at one revision, read or being read. */
interface CachedId {
    readonly revision: string;
    readonly id: Promise<string | null>;
}

/**
 * Reads the id a knowledge base declares in `kb.yaml` at its source's root. A knowledge base
 * without a valid one is not served.
 *
 * The revision asked about is the indexed one (the stored cursor), so a change to `kb.yaml` counts
 * once it is indexed; before the first index run it is the source's head. A revision never changes,
 * so the file is read once per revision. A failed read is not kept: the next call reads again.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseIdService {
    private readonly cache = new Map<string, CachedId>();
    private readonly log: BaseLogger;

    public constructor(
        private readonly sources: SourceAdapterFactory,
        private readonly knowledgeBases: KnowledgeBaseRepository,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KB_ID');
    }

    /** The declared id; `503` when there is no valid one or the source cannot be read. */
    public async require(kb: KnowledgeBaseConfig): Promise<string> {
        const id = await this.find(kb);

        if (CommonUtils.isNull(id)) {
            throw new ServiceUnavailable(`Knowledge base ${kb.id} is not served: no valid id in ${KB_YAML_PATH} at its source root.`);
        }

        return id;
    }

    /** Those of `knowledgeBases` that declare a valid id; the first refusal when none does. */
    public async served(knowledgeBases: readonly KnowledgeBaseConfig[]): Promise<KnowledgeBaseConfig[]> {
        const results = await Promise.allSettled(knowledgeBases.map((kb) => this.require(kb)));
        const served = knowledgeBases.filter((_kb, index) => results[index].status === 'fulfilled');
        const refused = results.find((result) => result.status === 'rejected');

        if (CommonUtils.isEmpty(served) && CommonUtils.notUndefined(refused)) {
            throw refused.reason;
        }

        return served;
    }

    /** The link id of every served one of `knowledgeBases`, by knowledge base id. */
    public async linkIds(knowledgeBases: readonly KnowledgeBaseConfig[]): Promise<KnowledgeBaseLinkId[]> {
        const served = await this.served(knowledgeBases);

        return Promise.all(served.map(async (candidate) => ({ kb: candidate.id, linkId: await this.require(candidate) })));
    }

    /** A database error reading the cursor propagates as itself: only a failed source read is a `503`. */
    private async find(kb: KnowledgeBaseConfig): Promise<string | null> {
        const cursor = await this.knowledgeBases.getCursor(kb.id);

        try {
            const revision = cursor ?? await this.sources.get(kb).head?.();

            return CommonUtils.isUndefined(revision) ? null : await this.at(kb, revision);
        } catch (error) {
            this.log.warn('Knowledge base id could not be read.', {
                event: 'KB_ID_UNREADABLE',
                knowledgeBase: kb.id,
                error: error instanceof Error ? error.message : String(error)
            });

            throw new ServiceUnavailable(`Knowledge base ${kb.id} is not served: ${KB_YAML_PATH} could not be read from its source.`);
        }
    }

    private at(kb: KnowledgeBaseConfig, revision: string): Promise<string | null> {
        const cached = this.cache.get(kb.id);

        if (CommonUtils.notUndefined(cached) && cached.revision === revision) {
            return cached.id;
        }

        const id = this.read(kb, revision).catch((error: unknown) => {
            if (this.cache.get(kb.id)?.revision === revision) {
                this.cache.delete(kb.id);
            }

            throw error;
        });

        this.cache.set(kb.id, { revision, id });

        return id;
    }

    /** Throws only when the source fails; anything wrong with the file itself is `null`. */
    private async read(kb: KnowledgeBaseConfig, revision: string): Promise<string | null> {
        const file = await this.sources.get(kb).file?.(KB_YAML_PATH, revision) ?? null;
        const id = CommonUtils.isNull(file) ? null : this.parse(file.content);

        if (CommonUtils.isNull(id)) {
            this.log.warn('Knowledge base declares no valid id; it is not served.', {
                event: 'KB_ID_INVALID',
                knowledgeBase: kb.id,
                revision
            });
        }

        return id;
    }

    private parse(content: string): string | null {
        try {
            return KbYamlSchema.safeParse(parse(content, { schema: 'core', uniqueKeys: true })).data?.id ?? null;
        } catch {
            return null;
        }
    }
}
