import { posix } from 'node:path';
import { ZodValidator } from '@radoslavirha/tsed-common';
import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import { z } from 'zod';
import { GitRoot } from '../models/config/GitRoot.enum.js';
import { GitRoots } from '../models/config/GitRoots.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseRules, RulesFinding } from '../rules/KnowledgeBaseRules.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { KnowledgeBaseRulesService } from './KnowledgeBaseRulesService.js';

/**
 * `name` of each entry in a `400`'s `errors` that is one finding of the KB's frontmatter rules,
 * beside `file` (the schema), `path` (in the frontmatter) and `message`.
 */
export const RULES_FINDING_ERROR_NAME = 'RULES_FINDING';

/**
 * Applies a knowledge base's frontmatter schemas (`.ok/config.yml`, read by
 * {@link KnowledgeBaseRulesService}) to one document, as OpenKnowledge does: when
 * `contentRules.frontmatter.enabled` is set, every enabled mapping whose `appliesTo` matches the
 * document's path validates its frontmatter, and a schema in scope through several mappings
 * validates once. The path is the one inside `git.contentRoot`, without extension; a document
 * outside the content root (the mirror root) is in no scope.
 *
 * A write is refused on any finding ({@link check}); the indexer only reports them.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class FrontmatterRulesService {
    public constructor(
        private readonly rules: KnowledgeBaseRulesService,
        private readonly sources: SourceAdapterFactory
    ) {}

    /** Every way `frontmatter` of the document at `id` breaks `rules`; empty when it breaks none. */
    public findings(kb: KnowledgeBaseConfig, rules: KnowledgeBaseRules, id: string, frontmatter: Readonly<Record<string, unknown>>): RulesFinding[] {
        if (!rules.enabled) {
            return [];
        }

        const location = GitRoots.locate(kb.git, id);

        if (location?.root !== GitRoot.Content) {
            return [];
        }

        const path = location.relative.slice(0, location.relative.length - posix.extname(location.relative).length);
        const files = new Set(rules.mappings.filter((mapping) => mapping.enabled && mapping.scope.matches(path)).map((mapping) => mapping.file));
        const findings: RulesFinding[] = [];

        for (const file of files) {
            const validator = rules.validators.get(file);

            // A schema that did not load is reported in the rules' errors; it validates nothing.
            if (CommonUtils.notUndefined(validator)) {
                findings.push(...this.validate(file, validator, frontmatter));
            }
        }

        return findings;
    }

    /**
     * Refuses a write whose frontmatter breaks the KB's rules at the source's head: a `400` whose
     * `errors` hold one {@link RULES_FINDING_ERROR_NAME} entry per finding. A source that cannot
     * name its head has no rules to check.
     */
    public async check(kb: KnowledgeBaseConfig, id: string, frontmatter: Readonly<Record<string, unknown>>): Promise<void> {
        const source = this.sources.get(kb);

        if (CommonUtils.isUndefined(source.head)) {
            return;
        }

        const rules = await this.rules.at(kb, await source.head());
        const findings = this.findings(kb, rules, id, frontmatter);

        if (CommonUtils.isEmpty(findings)) {
            return;
        }

        const listed = findings.map((finding) => `${FrontmatterRulesService.where(finding)}: ${finding.message} (${finding.file})`).join('; ');

        throw Object.assign(new BadRequest(`${id} breaks the knowledge base's frontmatter rules: ${listed}`), {
            errors: findings.map((finding) => ({ name: RULES_FINDING_ERROR_NAME, ...finding }))
        });
    }

    private validate(file: string, validator: z.ZodType, frontmatter: Readonly<Record<string, unknown>>): RulesFinding[] {
        try {
            ZodValidator.validate(validator, frontmatter);

            return [];
        } catch (error) {
            if (!(error instanceof z.ZodError)) {
                throw error;
            }

            return error.issues.map((issue) => ({ file, path: issue.path.map(String).join('.'), message: FrontmatterRulesService.message(issue) }));
        }
    }

    /** Zod's message, except for a missing required key, which it words as "expected nonoptional". */
    private static message(issue: z.core.$ZodIssue): string {
        return issue.code === 'invalid_type' && issue.expected === 'nonoptional' ? 'Required, but missing.' : issue.message;
    }

    private static where(finding: RulesFinding): string {
        return StringUtils.isNotEmpty(finding.path) ? finding.path : 'frontmatter';
    }
}
