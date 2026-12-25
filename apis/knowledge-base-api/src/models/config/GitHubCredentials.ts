import { createHash } from 'node:crypto';
import { CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import type { GitHubConfig } from './GitHubConfig.js';

/** What the git source authenticates to GitHub as — the config's App or token — told apart and defaulted. */
export class GitHubCredentials {
    /**
     * Runs before the config union: an entry without `type` is a GitHub App, as every entry was
     * before tokens. Anything else passes through untouched, so the union still reports it.
     */
    public static withDefaultType(value: unknown): unknown {
        // Raw config: a plain object is all the guard below may assume.
        const raw = value as Record<string, unknown> | null | undefined;

        return ObjectUtils.isPlainObject(raw) && CommonUtils.isUndefined(raw.type) ? { ...raw, type: 'app' } : value;
    }

    /**
     * Tells credentials apart without holding one: an App by its client ID, a token by the file it
     * is read from, or by a hash of an inline value. Safe in a map key; never log it all the same.
     */
    public static key(config: GitHubConfig): string {
        if (config.type === 'app') {
            return `app:${config.clientId}`;
        }

        return config.token.source === 'file'
            ? `token:file:${config.token.path}`
            : `token:value:${createHash('sha256').update(config.token.value).digest('hex').slice(0, 16)}`;
    }
}
