import { describe, expect, it } from 'vitest';
import type { GitHubAppConfig } from './GitHubAppConfig.js';
import { GitHubCredentials } from './GitHubCredentials.js';
import type { GitHubTokenConfig } from './GitHubTokenConfig.js';

const OPTIONS = { baseUrl: 'https://api.github.test', timeoutMs: 1000, retries: 0 };
const token = (value: string): GitHubTokenConfig => ({ ...OPTIONS, type: 'token', token: { source: 'value', value } });

describe('GitHubCredentials', () => {
    describe('key', () => {
        it('names an App by its client ID', () => {
            const app: GitHubAppConfig = { ...OPTIONS, type: 'app', clientId: 'Iv-1', privateKey: { source: 'value', value: 'pem' } };

            expect(GitHubCredentials.key(app)).toBe('app:Iv-1');
        });

        it('names a token by the file it is read from, so a rotation keeps the key', () => {
            expect(GitHubCredentials.key({ ...OPTIONS, type: 'token', token: { source: 'file', path: '/run/secrets/github-token' } }))
                .toBe('token:file:/run/secrets/github-token');
        });

        it('tells inline tokens apart without holding either', () => {
            const first = GitHubCredentials.key(token('github_pat_first'));

            expect(first).not.toContain('github_pat_first');
            expect(first).not.toBe(GitHubCredentials.key(token('github_pat_second')));
            expect(first).toBe(GitHubCredentials.key(token('github_pat_first')));
        });
    });

    describe('withDefaultType', () => {
        it('reads an entry without type as a GitHub App', () => {
            expect(GitHubCredentials.withDefaultType({ clientId: 'Iv-1' })).toEqual({ clientId: 'Iv-1', type: 'app' });
        });

        it('keeps an explicit type and passes anything else through', () => {
            expect(GitHubCredentials.withDefaultType({ type: 'token' })).toEqual({ type: 'token' });
            expect(GitHubCredentials.withDefaultType('nope')).toBe('nope');
        });
    });
});
