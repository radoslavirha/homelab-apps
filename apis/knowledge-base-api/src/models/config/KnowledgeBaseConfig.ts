import z from 'zod';
import { KNOWLEDGE_BASE_ID_PATTERN } from '../KnowledgeBaseId.js';
import { ContentType } from './ContentType.enum.js';
import { GitRootSchema, GitSourceConfigSchema } from './GitSourceConfig.js';
import { KnowledgeBaseLayout } from './KnowledgeBaseLayout.enum.js';
import { KnowledgeBaseSource } from './KnowledgeBaseSource.enum.js';
import { KnowledgeBaseRolesSchema } from './KnowledgeBaseRolesConfig.js';

export const ChunkingConfigSchema = z.object({
    maxChars: z.number().int().min(200).default(3000)
        .describe('A section longer than this is split at paragraph boundaries, the heading kept on every part. 3000 is what the model measurement ran with: chunks p50 721, p95 2719, max 3226 characters on the development KB — inside embeddinggemma\'s 2k-token context.'),
    overlapChars: z.number().int().nonnegative().default(0)
        .describe('Trailing paragraphs of one part repeated at the start of the next, up to this length.')
}).prefault({}).describe('How documents are cut into chunks.');

/** A file in the source, by its path from the source's root. */
export const ConventionsPathSchema = z.string().min(1).regex(/^[^/]/, 'A path inside the source, without a leading /.');

const KnowledgeBaseBaseSchema = z.object({
    id: z.string().regex(KNOWLEDGE_BASE_ID_PATTERN).describe('The local handle: stored in `documents.kb`; what callers pass as `kb`. Not the id links name, which the source declares in `kb.yaml` at its root.'),
    contentType: z.enum(ContentType).default(ContentType.Markdown)
        .describe('Picks the chunker. `MARKDOWN`: Markdown with optional YAML frontmatter, chunked at H2/H3. A fallback: `contentType` in the repository\'s `kb.yaml` wins.'),
    tsConfig: z.string().regex(/^[a-z_]+$/).default('english')
        .describe('Postgres text search configuration for this KB\'s full-text index, e.g. `english`, `simple`.'),
    models: z.array(z.string().min(1)).default([])
        .describe('Embedding models this KB is embedded with, by `embeddings.models[].name`; each must be declared there. The **first** answers questions; the others are built alongside for comparison. Empty means full-text only.'),
    roles: KnowledgeBaseRolesSchema
        .describe('Who may do what in this KB: each level (`READER`, `EDITOR`, `ADMIN`) mapped to the IdP roles that grant it, one string or a list. Levels are independent — list a role under every level it should hold.'),
    conventionsPath: ConventionsPathSchema.optional()
        .describe('The file in the source that holds this KB\'s house rules — formats, frontmatter, areas, naming — e.g. `README.md`, without a leading `/`. `GET /conventions` serves it, read from the source as it is now, so it need not be under the content root. A fallback: `conventionsPath` in `kb.yaml` wins. Unset in both: the KB publishes none.'),
    skillsPath: GitRootSchema.optional()
        .describe('The folder in the source that holds this KB\'s skills, ending in `/`, e.g. `skills/`: each skill is a folder with a `SKILL.md`. `GET /skills` serves them as they are at the indexed revision, and nothing under it is indexed or written through the API. A fallback: `skillsPath` in `kb.yaml` wins. Unset in both: the KB serves none.'),
    chunking: ChunkingConfigSchema,
    links: z.object({
        exclude: z.array(z.string().min(1)).default([])
            .describe('Globs over a document\'s path from the source\'s root, e.g. `**/CHANGELOG.md`. A matching document is indexed and searched, but its links are not recorded. A fallback: `links.exclude` in `kb.yaml` wins.')
    }).prefault({}).describe('Which documents\' links are recorded.'),
    layout: z.enum(KnowledgeBaseLayout).optional()
        .describe('The convention the content follows. `OKF_V0_3`: an OKF v0.3 bundle — `index.md` and `log.md` at any level, and files and folders whose names start with `.`, are not indexed; a file without `type` is still indexed; every other OKF rule comes from the KB\'s schemas. Needs a source whose documents have paths. A fallback: `layout: OKF` in `kb.yaml` wins, its version read from `okf_version` in the content root\'s `index.md`. Unset in both: no convention.')
});

export const GitKnowledgeBaseConfigSchema = KnowledgeBaseBaseSchema.extend({
    source: z.literal(KnowledgeBaseSource.Git).describe('`GIT`: documents are read from a GitHub repository.'),
    git: GitSourceConfigSchema.describe('The GitHub repository this knowledge base is read from.')
});

/** One knowledge base. A second source is a second member of this union. */
export const KnowledgeBaseConfigSchema = z.discriminatedUnion('source', [GitKnowledgeBaseConfigSchema]);

export type ChunkingConfig = z.infer<typeof ChunkingConfigSchema>;
export type GitKnowledgeBaseConfig = z.infer<typeof GitKnowledgeBaseConfigSchema>;
export type KnowledgeBaseConfig = z.infer<typeof KnowledgeBaseConfigSchema>;
