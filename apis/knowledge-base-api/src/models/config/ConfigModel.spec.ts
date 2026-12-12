import { ConfigDocs } from '@radoslavirha/tsed-configuration';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ConfigSchema } from './ConfigModel.js';

const base = (): Record<string, unknown> => ({
    ...JSON.parse(readFileSync(new URL('../../../config/test.json', import.meta.url), 'utf-8')),
    serviceName: 'knowledge-base-api',
    version: '0.1.0',
    description: 'test'
});

const issues = (config: Record<string, unknown>): string[] => {
    const result = ConfigSchema.safeParse(config);

    return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
};

describe('ConfigSchema', () => {
    it('accepts the test configuration and fills in the defaults', () => {
        const config = ConfigSchema.parse(base());

        expect(config.knowledgeBases[0]).toMatchObject({
            contentType: 'MARKDOWN',
            chunking: { maxChars: 3000, overlapChars: 0 },
            git: { contentRoot: 'content/', mirrorRoot: 'mirror/', exclude: [], extensions: ['.md'] }
        });
        expect(config.database).toMatchObject({ sslMode: 'DISABLE', pool: { max: 5 } });
        expect(config.search).toMatchObject({ rrfK: 60, weights: { fullText: 0, vector: 1 }, fullTextMatch: 'ANY' });
        expect(config.embeddings.keepAlive).toBe('1m');
        expect(config.indexer.maxScheduledEmbeddings).toBe(300);
        expect(config.indexer).toMatchObject({ intervalMs: 300_000 });
    });

    it('fails at boot when a knowledge base names an undeclared model', () => {
        const config = base();

        (config.knowledgeBases as { models: string[] }[])[0].models = ['missing:1b'];

        expect(issues(config)).toContain('knowledgeBases.0.models.0: Model "missing:1b" is not declared in embeddings.models.');
    });

    it('fails at boot when a git knowledge base has no GitHub App', () => {
        const config = base();

        delete config.github;

        expect(issues(config)).toContain('github: Knowledge base "development" has source GIT, which needs github, its own or the root one.');
    });

    it('accepts a git knowledge base with a GitHub App of its own and no root one', () => {
        const config = base();
        const { github } = config;
        const [kb] = config.knowledgeBases as Record<string, unknown>[];

        delete config.github;
        config.knowledgeBases = [{ ...kb, git: { contentRoot: 'content/', github } }];

        expect(issues(config)).toEqual([]);
    });

    describe('github', () => {
        const TOKEN = { type: 'token', token: { source: 'file', path: '/run/secrets/github-token' } };
        const withKb = (config: Record<string, unknown>, git: Record<string, unknown>): Record<string, unknown> => {
            const [kb] = config.knowledgeBases as Record<string, unknown>[];

            return { ...config, knowledgeBases: [{ ...kb, git: { contentRoot: 'content/', ...git } }] };
        };

        it('reads an App entry written before tokens, without type, as an App', () => {
            const config = ConfigSchema.parse(base());

            expect(config.github).toMatchObject({ type: 'app', clientId: 'Iv-test-client-id', retries: 0 });
        });

        it('reads a knowledge base\'s own App without type as an App', () => {
            const config = base();

            expect(ConfigSchema.parse(withKb(config, { github: config.github })).knowledgeBases[0].git.github).toMatchObject({ type: 'app' });
        });

        it('accepts a root token with git.repository, and fills in the client defaults', () => {
            const config = ConfigSchema.parse(withKb({ ...base(), github: TOKEN }, { repository: 'owner/repo' }));

            expect(config.github).toEqual({ ...TOKEN, baseUrl: 'https://api.github.com', timeoutMs: 15_000, retries: 3 });
        });

        it('accepts a knowledge base\'s own token with git.repository', () => {
            expect(issues(withKb(base(), { repository: 'owner/repo', github: TOKEN }))).toEqual([]);
        });

        it('fails at boot when a knowledge base on the root token has no git.repository', () => {
            expect(issues({ ...base(), github: TOKEN })).toContain('knowledgeBases.0.git.repository: Knowledge base "development" reads GitHub with a token, which needs git.repository.');
        });

        it('fails at boot when a knowledge base on its own token has no git.repository', () => {
            expect(issues(withKb(base(), { github: TOKEN }))).toContain('knowledgeBases.0.git.repository: Knowledge base "development" reads GitHub with a token, which needs git.repository.');
        });

        it('does not ask for git.repository when the knowledge base\'s own App overrides a root token', () => {
            const config = base();

            expect(issues(withKb({ ...config, github: TOKEN }, { github: config.github }))).toEqual([]);
        });

        it('refuses a token entry without a token', () => {
            expect(issues(withKb({ ...base(), github: { type: 'token' } }, { repository: 'owner/repo' })).some((issue) => issue.startsWith('github.token'))).toBe(true);
        });

        it('refuses an unknown type', () => {
            expect(issues({ ...base(), github: { ...base().github as object, type: 'oauth' } }).some((issue) => issue.startsWith('github'))).toBe(true);
        });
    });

    describe('conventionsPath', () => {
        const withConventions = (conventionsPath?: string): Record<string, unknown> => {
            const config = base();
            const [kb] = config.knowledgeBases as Record<string, unknown>[];

            config.knowledgeBases = [{ ...kb, conventionsPath }];

            return config;
        };

        it('is optional, so a configuration without it still parses', () => {
            expect(ConfigSchema.parse(withConventions()).knowledgeBases[0].conventionsPath).toBeUndefined();
        });

        it('refuses a path with a leading /', () => {
            expect(issues(withConventions('/README.md'))).toContain('knowledgeBases.0.conventionsPath: A path inside the source, without a leading /.');
        });
    });

    describe('git.repository', () => {
        const withRepository = (repository: string): Record<string, unknown> => {
            const config = base();
            const [kb] = config.knowledgeBases as Record<string, unknown>[];

            config.knowledgeBases = [{ ...kb, git: { contentRoot: 'content/', repository } }];

            return config;
        };

        it('is optional', () => {
            expect(ConfigSchema.parse(base()).knowledgeBases[0].git.repository).toBeUndefined();
        });

        it.each(['owner/repo', 'Owner-1/repo.name_2', 'owner_x/REPO-3'])('accepts %s', (repository) => {
            expect(ConfigSchema.parse(withRepository(repository)).knowledgeBases[0].git.repository).toBe(repository);
        });

        it.each(['', 'repo', 'owner/', '/repo', 'owner/repo/extra', 'owner/re po', 'https://github.test/owner/repo', 'own.er/repo'])('refuses "%s"', (repository) => {
            expect(issues(withRepository(repository)).some((issue) => issue.startsWith('knowledgeBases.0.git.repository'))).toBe(true);
        });
    });

    describe('git.contentRoot and git.mirrorRoot', () => {
        const withGit = (git: Record<string, unknown>): Record<string, unknown> => {
            const config = base();
            const [kb] = config.knowledgeBases as Record<string, unknown>[];

            config.knowledgeBases = [{ ...kb, git }];

            return config;
        };

        it('fails at boot when a knowledge base has no content root, or no git at all', () => {
            const config = base();
            const [kb] = config.knowledgeBases as Record<string, unknown>[];

            delete kb.git;

            expect(issues(withGit({ mirrorRoot: 'mirror/' }))).toContain('knowledgeBases.0.git.contentRoot: Invalid input: expected string, received undefined');
            expect(issues(config)).toContain('knowledgeBases.0.git: Invalid input: expected object, received undefined');
        });

        it('takes the mirror root as optional', () => {
            expect(ConfigSchema.parse(withGit({ contentRoot: 'content/' })).knowledgeBases[0].git.mirrorRoot).toBeUndefined();
        });

        it.each(['content/', 'docs/content/', 'a.b/'])('accept the folder %s', (root) => {
            expect(ConfigSchema.parse(withGit({ contentRoot: root })).knowledgeBases[0].git.contentRoot).toBe(root);
        });

        it.each(['', 'content', '/content/', 'content//', './content/', 'docs/../content/', '../content/'])('refuse "%s"', (root) => {
            expect(issues(withGit({ contentRoot: root })).some((issue) => issue.startsWith('knowledgeBases.0.git.contentRoot'))).toBe(true);
        });
    });

    describe('auth', () => {
        const withIdp = (idp: Record<string, unknown>): Record<string, unknown> => ({ ...base(), auth: { IDP: idp } });

        it('accepts an unauthenticated IDP entry, with no change to the schema', () => {
            const config = ConfigSchema.parse(withIdp({
                type: 'unauthenticated',
                roles: ['knowledge-base-api.reader', 'knowledge-base-api.editor', 'knowledge-base-api.admin'],
                defaultSubject: 'developer',
                subjectHeader: 'X-User'
            }));

            expect(config.auth.IDP).toEqual({
                type: 'unauthenticated',
                roles: ['knowledge-base-api.reader', 'knowledge-base-api.editor', 'knowledge-base-api.admin'],
                defaultSubject: 'developer',
                subjectHeader: 'X-User',
                subjectKind: 'human'
            });
        });

        it('still accepts the bearer-jwt entry of the test configuration', () => {
            expect(ConfigSchema.parse(base()).auth.IDP?.type).toBe('bearer-jwt');
        });

        it('fails at boot when the IDP entry is missing, rather than admitting everyone', () => {
            expect(issues({ ...base(), auth: {} }).some((issue) => issue.startsWith('auth'))).toBe(true);
        });

        it('gives an unauthenticated entry without roles every role the knowledge bases map', () => {
            const config = ConfigSchema.parse(withIdp({ type: 'unauthenticated', defaultSubject: 'developer' }));

            expect(config.auth.IDP).toMatchObject({
                type: 'unauthenticated',
                roles: [
                    'knowledge-base-development.reader',
                    'knowledge-base-api.reader',
                    'knowledge-base-development.editor',
                    'knowledge-base-api.editor',
                    'knowledge-base-development.admin',
                    'knowledge-base-api.admin'
                ]
            });
        });

        it('keeps the roles an unauthenticated entry names', () => {
            const config = ConfigSchema.parse(withIdp({ type: 'unauthenticated', roles: ['knowledge-base-api.reader'], defaultSubject: 'developer' }));

            expect(config.auth.IDP).toMatchObject({ roles: ['knowledge-base-api.reader'] });
        });

        it('fails at boot on an unauthenticated entry that grants no role', () => {
            expect(issues(withIdp({ type: 'unauthenticated', roles: [], defaultSubject: 'developer' }))
                .some((issue) => issue.startsWith('auth.IDP.roles'))).toBe(true);
        });
    });

    describe('knowledgeBases[].roles', () => {
        /** The test configuration with its knowledge base's `roles` replaced. */
        const withAccess = (access: Record<string, unknown>): Record<string, unknown> => {
            const config = base();
            const [kb] = config.knowledgeBases as Record<string, unknown>[];
            const rest = Object.fromEntries(Object.entries(kb).filter(([key]) => key !== 'roles'));

            config.knowledgeBases = [{ ...rest, ...access }];

            return config;
        };

        it('reads a single role per level as a list of one', () => {
            const config = ConfigSchema.parse(withAccess({ roles: { READER: 'kb.reader', EDITOR: 'kb.editor', ADMIN: 'kb.admin' } }));

            expect(config.knowledgeBases[0].roles).toEqual({ READER: ['kb.reader'], EDITOR: ['kb.editor'], ADMIN: ['kb.admin'] });
        });

        it.each(['READER', 'EDITOR', 'ADMIN'])('fails at boot without %s: every level is mapped explicitly', (level) => {
            const roles = Object.fromEntries(['READER', 'EDITOR', 'ADMIN'].filter((name) => name !== level).map((name) => [name, [`kb.${name}`]]));

            expect(issues(withAccess({ roles })).some((issue) => issue.startsWith(`knowledgeBases.0.roles.${level}`))).toBe(true);
        });

        it('fails at boot on the removed readers field: roles.READER replaced it', () => {
            expect(issues(withAccess({ readers: ['knowledge-base-api.reader'] })).some((issue) => issue.startsWith('knowledgeBases.0.roles'))).toBe(true);
        });

        it('fails at boot on an empty role list', () => {
            expect(issues(withAccess({ roles: { READER: [], EDITOR: ['e'], ADMIN: ['a'] } })).some((issue) => issue.startsWith('knowledgeBases.0.roles.READER'))).toBe(true);
        });
    });

    it('fails at boot on duplicate knowledge base ids', () => {
        const config = base();
        const [kb] = config.knowledgeBases as unknown[];

        config.knowledgeBases = [kb, kb];

        expect(issues(config)).toContain('knowledgeBases.1.id: Duplicate knowledge base id "development".');
    });

    it('requires a CA file to verify the server', () => {
        const config = base();

        config.database = { ...(config.database as object), sslMode: 'VERIFY_FULL' };

        expect(issues(config)).toContain('database.caFile: database.caFile is required when sslMode is VERIFY_FULL');
    });

    it('requires the {text} placeholder in a document template', () => {
        const config = base();

        (config.embeddings as { models: { documentTemplate: string }[] }).models[0].documentTemplate = 'title: {title}';

        expect(issues(config).some((issue) => issue.startsWith('embeddings.models.0.documentTemplate'))).toBe(true);
    });
});

describe('layout', () => {
    it('parses without a layout', () => {
        expect(ConfigSchema.parse(base()).knowledgeBases[0].layout).toBeUndefined();
    });

    it('refuses a layout value that is not known', () => {
        const config = base();

        (config.knowledgeBases as { layout?: string }[])[0].layout = 'WIKI';

        expect(issues(config).some((issue) => issue.startsWith('knowledgeBases.0.layout'))).toBe(true);
    });
});

describe('CONFIGURATION.md', () => {
    it('Should match the configuration schema', async () => {
        expect.assertions(1);
        await expect(ConfigDocs.render(ConfigSchema, { title: 'knowledge-base-api' }))
            .toMatchFileSnapshot('../../../CONFIGURATION.md');
    });
});
