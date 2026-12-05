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
}

/** Something in the rules that could not be read: the file it is in, and why. */
export interface RulesError {
    readonly file: string;
    readonly message: string;
}

/**
 * The rules a knowledge base's repository holds at one commit: `.ok/config.yml` and the schema
 * files it names. Nothing here is validated against yet; a broken part is an entry in `errors`,
 * and whatever else could be read is kept.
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
    readonly errors: readonly RulesError[];
}
