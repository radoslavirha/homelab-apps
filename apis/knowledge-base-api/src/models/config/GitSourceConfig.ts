import z from 'zod';
import { GitHubConfigSchema } from './GitHubConfig.js';

/** `owner/name`, in the characters GitHub allows in each. */
const GITHUB_REPOSITORY_PATTERN = /^[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$/;

/** A folder inside the repository: one or more segments, each ending in `/`, none `.` or `..`, no leading `/`. */
const ROOT_PATTERN = /^(?:(?!\.\.?\/)[^/]+\/)+$/;

export const GitRootSchema = z.string().regex(ROOT_PATTERN, 'A folder inside the repository, ending in /, without a leading / and without . or .. segments.');

export const GitSourceConfigSchema = z.object({
    branch: z.string().min(1).optional().describe('Branch to index. Defaults to the repository\'s default branch.'),
    contentRoot: GitRootSchema.optional()
        .describe('The folder holding this KB\'s content, e.g. `content/`; any structure inside it. Indexed, and the only place the write routes write. The rest of the repository (generated HTML, `.ok/`, CI, README) is neither, except `mirrorRoot`. A fallback: the repository\'s own `.ok/config.yml` `content.dir`, or `contentRoot` in `kb.yaml`, wins.'),
    mirrorRoot: GitRootSchema.optional()
        .describe('A folder of read-only copies of other repositories\' docs, e.g. `copies/`; indexed beside `contentRoot`, never written. Neither root may lie inside the other. A fallback: `mirror.root` in `kb.yaml` wins.'),
    exclude: z.array(z.string()).default([])
        .describe('Path prefixes never indexed, even under a root — e.g. `content/drafts/`. A fallback: `exclude` in `kb.yaml` wins.'),
    extensions: z.array(z.string().startsWith('.')).default(['.md'])
        .describe('File extensions to index, each starting with `.`. A file is indexed when its path is under `contentRoot` or `mirrorRoot`, ends in one of these, and is under no `exclude` prefix. A fallback: `extensions` in `kb.yaml` wins.'),
    repository: z.string().regex(GITHUB_REPOSITORY_PATTERN).optional()
        .describe('`owner/name` of the repository to read, from those the App covers, compared case-insensitively. Required when the App covers several, and always with a token. Comes from a secret, never from values.'),
    github: GitHubConfigSchema.optional()
        .describe('The GitHub App or token of this knowledge base. Defaults to the root `github`.')
});

export type GitSourceConfig = z.infer<typeof GitSourceConfigSchema>;
