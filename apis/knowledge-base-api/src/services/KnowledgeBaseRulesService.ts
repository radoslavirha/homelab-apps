import { posix } from 'node:path';
import { ZodValidator } from '@radoslavirha/tsed-common';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { ArrayUtils, BooleanUtils, CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { parse } from 'yaml';
import { z } from 'zod';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { AppliesTo } from '../rules/AppliesTo.js';
import { JsonSchemaValidator } from '../rules/JsonSchemaValidator.js';
import type { JsonSchema, KnowledgeBaseRules, RulesError, RulesMapping } from '../rules/KnowledgeBaseRules.js';
import { OK_CONFIG_PATH, OkConfigSchema, OkSchemaMappingSchema } from '../rules/OkConfigSchema.js';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { SourceFile } from '../sources/SourceWriter.js';

/** The rules of one knowledge base at one revision, read or being read. */
interface CachedRules {
    readonly revision: string;
    readonly rules: Promise<KnowledgeBaseRules>;
}

/**
 * Reads a knowledge base's rules from its own source — `.ok/config.yml`
 * (`content.dir`, `contentRules.frontmatter`) and the JSON Schema files it names, the files OpenKnowledge reads —
 * at a given revision, and keeps the last revision's per knowledge base.
 *
 * A revision is opaque (git: a commit SHA) and never changes, so its rules are read once: asking
 * again for the same revision fetches nothing, and a new revision replaces the old entry. The index
 * run asks at the revision it indexed; `GET /status` asks at the stored cursor, which on a pod that
 * ran the index is already here.
 *
 * Each schema and each `appliesTo` is compiled here, once per revision, so a write and an index run
 * only apply them.
 *
 * Never fails: a missing config means no rules; a broken config, a malformed mapping, a glob that
 * does not compile, a missing or unparseable schema file, a schema ajv refuses (strict mode: a
 * keyword it would otherwise ignore) is an entry in `errors`, logged once per revision, and the rest
 * is kept.
 * When the source itself fails (unreachable), that is reported the same way but not kept, so
 * the next call reads again.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseRulesService {
    private readonly cache = new Map<string, CachedRules>();
    private readonly log: BaseLogger;

    public constructor(
        private readonly sources: SourceAdapterFactory,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KB_RULES');
    }

    /**
     * The knowledge base's rules at `revision`; read from the source only the first time. `signal`
     * cancels that read; a cancelled read is reported like a source failure and not kept.
     */
    public at(kb: KnowledgeBaseConfig, revision: string, signal?: AbortSignal): Promise<KnowledgeBaseRules> {
        const cached = this.cache.get(kb.id);

        if (CommonUtils.notUndefined(cached) && cached.revision === revision) {
            return cached.rules;
        }

        const rules = this.load(kb, revision, signal);

        this.cache.set(kb.id, { revision, rules });

        return rules;
    }

    /**
     * Throws when `content.dir` names another folder than `git.contentRoot`: `/` links would be
     * resolved against the wrong root. An unset `content.dir` passes.
     */
    public assertContentDir(kb: KnowledgeBaseConfig, rules: KnowledgeBaseRules): void {
        if (CommonUtils.isUndefined(rules.contentDir) || CommonUtils.isUndefined(kb.git.contentRoot)) {
            return;
        }

        const folder = (path: string): string => posix.join(path, './').replace(/\/$/, '');

        if (folder(rules.contentDir) !== folder(kb.git.contentRoot)) {
            throw new Error(`${OK_CONFIG_PATH} sets content.dir to "${rules.contentDir}", but git.contentRoot of knowledge base "${kb.id}" is "${kb.git.contentRoot}"; they must name the same folder.`);
        }
    }

    private async load(kb: KnowledgeBaseConfig, revision: string, signal?: AbortSignal): Promise<KnowledgeBaseRules> {
        let rules: KnowledgeBaseRules;

        try {
            rules = await this.read(this.sources.get(kb), revision, signal);
        } catch (error) {
            // Nothing says the rules are broken, only that the source did not answer: ask again next time.
            if (this.cache.get(kb.id)?.revision === revision) {
                this.cache.delete(kb.id);
            }

            rules = this.none(revision, false, [{ file: OK_CONFIG_PATH, message: `Could not be read: ${KnowledgeBaseRulesService.message(error)}` }]);
        }

        if (CommonUtils.isEmpty(rules.errors)) {
            this.log.info('Knowledge base rules read.', {
                event: 'KB_RULES_LOADED',
                knowledgeBase: kb.id,
                revision,
                config: rules.config,
                mappings: rules.mappings.length
            });
        } else {
            this.log.warn('Knowledge base rules have errors; the rest of them is kept.', {
                event: 'KB_RULES_INVALID',
                knowledgeBase: kb.id,
                revision,
                errors: rules.errors.map((error) => `${error.file}: ${error.message}`)
            });
        }

        return rules;
    }

    /** Throws only when the source fails; anything wrong with the files themselves is an error entry. */
    private async read(source: SourceAdapter, revision: string, signal?: AbortSignal): Promise<KnowledgeBaseRules> {
        if (CommonUtils.isUndefined(source.file)) {
            return this.none(revision, false, []);
        }

        const file = await source.file(OK_CONFIG_PATH, revision, signal);

        if (CommonUtils.isNull(file)) {
            return this.none(revision, false, []);
        }

        let config: z.infer<typeof OkConfigSchema>;

        try {
            // An empty file is a config without rules, not a broken one.
            config = ZodValidator.validate(OkConfigSchema, parse(file.content, { schema: 'core', uniqueKeys: true }) ?? {});
        } catch (error) {
            return this.none(revision, true, [{ file: OK_CONFIG_PATH, message: KnowledgeBaseRulesService.message(error) }]);
        }

        const frontmatter = config.contentRules?.frontmatter;
        const errors: RulesError[] = [];
        const mappings: RulesMapping[] = [];

        (frontmatter?.schemas ?? []).forEach((entry, index) => {
            const mapping = this.mapping(entry, `contentRules.frontmatter.schemas[${index}]`, errors);

            if (CommonUtils.notNull(mapping)) {
                mappings.push(mapping);
            }
        });

        const schemas = new Map<string, JsonSchema>();
        const validators = new Map<string, JsonSchemaValidator>();

        for (const path of new Set(mappings.map((mapping) => mapping.file))) {
            const schema = this.schema(path, await source.file(path, revision, signal), errors);

            if (CommonUtils.isNull(schema)) {
                continue;
            }

            schemas.set(path, schema);

            const validator = this.validator(path, schema, errors);

            if (CommonUtils.notNull(validator)) {
                validators.set(path, validator);
            }
        }

        return { revision, config: true, contentDir: config.content?.dir ?? undefined, enabled: frontmatter?.enabled ?? false, mappings, schemas, validators, errors };
    }

    /** One `schemas` entry, its `file` normalised; `null` (and an error) when it is malformed. */
    private mapping(entry: unknown, where: string, errors: RulesError[]): RulesMapping | null {
        let mapping: z.infer<typeof OkSchemaMappingSchema>;

        try {
            mapping = ZodValidator.validate(OkSchemaMappingSchema, entry);
        } catch (error) {
            errors.push({ file: OK_CONFIG_PATH, message: `${where}: ${KnowledgeBaseRulesService.message(error)}` });

            return null;
        }

        const file = posix.normalize(mapping.file);

        if (posix.isAbsolute(file) || file === '..' || file.startsWith('../')) {
            errors.push({ file: OK_CONFIG_PATH, message: `${where}: file must be a path relative to the repository root, got ${mapping.file}.` });

            return null;
        }

        // An absent or empty `appliesTo` means every document, as OpenKnowledge reads it.
        const appliesTo = CommonUtils.isNil(mapping.appliesTo) ? [] : ArrayUtils.toArray(mapping.appliesTo);
        const problems: string[] = [];
        const scope = AppliesTo.compile(appliesTo, problems);

        for (const problem of problems) {
            errors.push({ file: OK_CONFIG_PATH, message: `${where}: ${problem}` });
        }

        return { file, appliesTo, enabled: mapping.enabled ?? true, scope };
    }

    /** A schema compiled; `null` (and an error) when ajv refuses it, strict mode included. */
    private validator(path: string, schema: JsonSchema, errors: RulesError[]): JsonSchemaValidator | null {
        try {
            return JsonSchemaValidator.compile(schema);
        } catch (error) {
            errors.push({ file: path, message: `Not accepted by the validator: ${KnowledgeBaseRulesService.message(error)}` });

            return null;
        }
    }

    /** A schema file's JSON; `null` (and an error) when it is missing or is not a JSON Schema. */
    private schema(path: string, file: SourceFile | null, errors: RulesError[]): JsonSchema | null {
        if (CommonUtils.isNull(file)) {
            errors.push({ file: path, message: 'Not found at this revision.' });

            return null;
        }

        let schema: unknown;

        try {
            schema = JSON.parse(file.content);
        } catch (error) {
            errors.push({ file: path, message: KnowledgeBaseRulesService.message(error) });

            return null;
        }

        if (!ObjectUtils.isPlainObject(schema) && !BooleanUtils.isBoolean(schema)) {
            errors.push({ file: path, message: 'Not a JSON Schema: neither an object nor a boolean.' });

            return null;
        }

        return schema;
    }

    private none(revision: string, config: boolean, errors: RulesError[]): KnowledgeBaseRules {
        return { revision, config, enabled: false, mappings: [], schemas: new Map(), validators: new Map(), errors };
    }

    private static message(error: unknown): string {
        if (error instanceof z.ZodError) {
            return z.prettifyError(error).replaceAll('\n', ' ');
        }

        return error instanceof Error ? error.message : String(error);
    }
}
