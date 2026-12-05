import type { z } from 'zod';
import type { AppliesTo } from './AppliesTo.js';

/** A JSON Schema as a KB's schema file holds it: an object, or `true` / `false`. */
export type JsonSchema = Record<string, unknown> | boolean;

/** One `contentRules.frontmatter.schemas` entry of `.ok/config.yml`, as written. */
export interface RulesMapping {
    /** The schema file, relative to the repository root. */
    readonly file: string;
    /**
     * Globs over content-relative paths without extension; a leading `!` excludes. Empty means
     * every document (OpenKnowledge's reading of an absent `appliesTo`).
     */
    readonly appliesTo: readonly string[];
    /** `false` parks the mapping; absent means enabled. */
    readonly enabled: boolean;
    /** `appliesTo`, compiled; a glob that did not compile matches nothing and is in `errors`. */
    readonly scope: AppliesTo;
}

/** One way a document's frontmatter breaks a schema of its knowledge base. */
export interface RulesFinding {
    /** The schema file, relative to the repository root. */
    readonly file: string;
    /** Where in the frontmatter, dot-separated (`tags.0`); empty for the frontmatter as a whole. */
    readonly path: string;
    readonly message: string;
}

/** Something in the rules that could not be read: the file it is in, and why. */
export interface RulesError {
    readonly file: string;
    readonly message: string;
}

/**
 * The rules a knowledge base's repository holds at one commit: `.ok/config.yml` and the schema
 * files it names. A broken part is an entry in `errors`, and whatever else could be read is kept.
 */
export interface KnowledgeBaseRules {
    /** The revision the rules were read at: the indexed commit. */
    readonly commit: string;
    /** Whether the repository holds `.ok/config.yml` at that commit. Without one there are no rules. */
    readonly config: boolean;
    /** `contentRules.frontmatter.enabled`; OpenKnowledge's default is `false`. */
    readonly enabled: boolean;
    /** Every well-formed mapping, in the order written. A malformed one is in `errors` instead. */
    readonly mappings: readonly RulesMapping[];
    /** Each schema file that was read and parsed, by path. */
    readonly schemas: ReadonlyMap<string, JsonSchema>;
    /**
     * Each schema converted to Zod, by path. A schema the converter refuses, or one using a keyword
     * it would ignore, is in `errors` instead and validates nothing.
     */
    readonly validators: ReadonlyMap<string, z.ZodType>;
    readonly errors: readonly RulesError[];
}
