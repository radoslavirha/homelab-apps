import z from 'zod';
import { GitHubAppConfigSchema } from './GitHubAppConfig.js';
import { GitHubCredentials } from './GitHubCredentials.js';
import { GitHubTokenConfigSchema } from './GitHubTokenConfig.js';

/** What the git source authenticates to GitHub as: a GitHub App, or a token. An entry without `type` is an App. */
export const GitHubConfigSchema = z.preprocess(
    (value) => GitHubCredentials.withDefaultType(value),
    z.discriminatedUnion('type', [GitHubAppConfigSchema, GitHubTokenConfigSchema])
);

export type GitHubConfig = z.infer<typeof GitHubConfigSchema>;
