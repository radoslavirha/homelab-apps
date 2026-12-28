import z from 'zod';

/**
 * The most hits `GET /search` returns (its `limit` is 1–50). This server's own constant, not
 * imported from knowledge-base-api: the two apps share no code.
 */
export const API_MAX_SEARCH_LIMIT = 50;

/**
 * How many sections the search for the reserved places asks for per place. A document may match with
 * several sections, and one that is already among the hits is left out, so asking for as many
 * sections as places would leave places empty.
 */
export const RESERVED_SECTIONS_PER_PLACE = 5;

/**
 * One part of a comma-separated `filter` as knowledge-base-api reads it: `key:value`, or nothing, which it
 * skips. This server's own copy: the two apps share no code.
 */
const FILTER_PART = /^\s*(?:[\w.-]+\s*:\s*\S.*)?$/s;

/**
 * Per-leg RRF weights sent with every search, overriding the API's configured ones; 0 drops a
 * leg. The defaults match the API's own (vector only) but are this server's constants.
 */
export const McpSearchWeightsSchema = z.object({
    vector: z.number().min(0).max(10).default(1)
        .describe('RRF weight of the vector leg (0–10).'),
    fullText: z.number().min(0).max(10).default(0)
        .describe('RRF weight of the full-text leg (0–10).')
})
    .refine((weights) => weights.vector > 0 || weights.fullText > 0, 'At least one weight must be above 0: with both at 0 a search finds nothing.');

/**
 * Places in the answer of a search for documents that longer ones would crowd out. Which documents is
 * config: this server knows no frontmatter key of any knowledge base.
 */
export const McpSearchReservedSchema = z.object({
    // The API would answer a malformed filter with a 400 at every search, and the tool would blame the agent for it.
    filter: z.string()
        .refine((filter) => filter.includes(':') && filter.split(',').every((part) => FILTER_PART.test(part)), 'Expected `key:value` pairs separated by commas, at least one.')
        .describe('Which documents get the places: `key:value` pairs separated by commas, as the `filter` of the `search` tool. A repeated key means "or", different keys "and". Checked at start.'),
    limit: z.number().int().min(1).max(API_MAX_SEARCH_LIMIT / RESERVED_SECTIONS_PER_PLACE)
        .describe('How many documents at most, one section each.')
});

/**
 * How one endpoint searches its knowledge base. Config only — never a `search` tool argument —
 * so a model or a blend can be tried by editing config and restarting, without a release.
 */
export const McpSearchConfigSchema = z.object({
    defaultLimit: z.number().int().min(1).max(API_MAX_SEARCH_LIMIT).default(8)
        .describe('Hits returned when the agent gives no `limit`.'),
    maxLimit: z.number().int().min(1).max(API_MAX_SEARCH_LIMIT).default(API_MAX_SEARCH_LIMIT)
        .describe(`The most hits an agent gets: a larger \`limit\` is lowered to this. At most ${API_MAX_SEARCH_LIMIT}, the API's own cap.`),
    model: z.string().min(1).optional()
        .describe('Embedding model that answers the vector leg. Unset: the knowledge base\'s first configured model.'),
    weights: McpSearchWeightsSchema.prefault({})
        .describe('RRF weights, always sent: they override the API\'s configured weights.'),
    reserved: McpSearchReservedSchema.optional()
        .describe('Places kept for chosen documents next to the hits. A search without a `filter` then also returns `reserved`: the best documents this `filter` matches that are not among the hits. It costs a second search. Absent: hits only.')
})
    .refine((search) => search.defaultLimit <= search.maxLimit, { path: ['defaultLimit'], message: 'defaultLimit must not exceed maxLimit.' });

export type McpSearchConfig = z.infer<typeof McpSearchConfigSchema>;

/** The settings of an endpoint whose config has no `search` block. */
export const DEFAULT_SEARCH_CONFIG: McpSearchConfig = McpSearchConfigSchema.parse({});
