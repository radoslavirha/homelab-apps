import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Serializer } from '@radoslavirha/tsed-common';
import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { RequestError } from 'octokit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubBlobDTO } from '../../endpoints/github/dto/GitHubBlobDTO.js';
import { GitHubBranchDTO } from '../../endpoints/github/dto/GitHubBranchDTO.js';
import { GitHubCompareDTO } from '../../endpoints/github/dto/GitHubCompareDTO.js';
import { GitHubContentDTO } from '../../endpoints/github/dto/GitHubContentDTO.js';
import { GitHubRepositoryDTO } from '../../endpoints/github/dto/GitHubRepositoryDTO.js';
import { GitHubTreeDTO } from '../../endpoints/github/dto/GitHubTreeDTO.js';
import { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import type { GitKnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import { ConfigService } from '../../services/ConfigService.js';
import { TestFakes } from '../../test/TestFakes.js';
import type { SourceChanges } from '../SourceChanges.js';
import { SourceRoot } from '../SourceRoot.enum.js';
import { GitDocumentParser } from './GitDocumentParser.js';
import { GitFolderReader } from './GitFolderReader.js';
import { GitHubRepositoryService } from './GitHubRepositoryService.js';
import { GITHUB_COMPARE_FILE_LIMIT, GitSourceAdapter } from './GitSourceAdapter.js';
import { GitSourceWriter } from './GitSourceWriter.js';

/** The wire shapes GitHub sends, deserialized the way the endpoint does it. */
const REPOSITORY = Serializer.deserialize({
    name: 'kb',
    owner: { login: 'someone' },
    default_branch: 'main',
    html_url: 'https://github.test/someone/kb'
}, GitHubRepositoryDTO);

const branch = (sha: string): GitHubBranchDTO => Serializer.deserialize({ name: 'main', commit: { sha } }, GitHubBranchDTO);

const compare = (body: object): GitHubCompareDTO => Serializer.deserialize({ status: 'ahead', files: [], ...body }, GitHubCompareDTO);

const notFound = (): RequestError => new RequestError('Not Found', 404, { request: { method: 'GET', url: 'x', headers: {} } });

const BLOBS: Record<string, string> = {
    'sha-note': '---\ndate: 2026-10-13\ntype: decision\nrepos: [homelab]\n---\n\n# A note\n\n## Decision\n\nYes.\n',
    'sha-spec': '---\nstatus: draft\ncreated: 2026-10-14\n---\n# A spec\n',
    'sha-mirror': '# Architecture\n'
};

const TREE = Serializer.deserialize({
    sha: 'head',
    truncated: false,
    tree: [
        { path: 'content/raw', type: 'tree', sha: 'sha-dir' },
        { path: 'README.md', type: 'blob', sha: 'sha-readme' },
        { path: 'content/raw/2026-01-09-note.md', type: 'blob', sha: 'sha-note' },
        { path: 'content/work/2026-01-10-x/spec.md', type: 'blob', sha: 'sha-spec' },
        { path: 'mirror/homelab/docs/architecture.md', type: 'blob', sha: 'sha-mirror' },
        { path: 'mirror/homelab/_history.md', type: 'blob', sha: 'sha-history' },
        { path: 'mirror/iot-esphome/relays.yaml', type: 'blob', sha: 'sha-yaml' },
        { path: 'mirror/vendor', type: 'commit', sha: 'sha-submodule' }
    ]
}, GitHubTreeDTO);

/** A content root and a mirror root, with generated files outside both. */
const ROOTED_TREE = Serializer.deserialize({
    sha: 'head',
    truncated: false,
    tree: [
        { path: 'README.md', type: 'blob', sha: 'sha-readme' },
        { path: '.ok/notes.md', type: 'blob', sha: 'sha-ok' },
        { path: 'site/index.md', type: 'blob', sha: 'sha-site' },
        { path: 'site/content/copy.md', type: 'blob', sha: 'sha-site-copy' },
        { path: 'notes/2026-01-09-note.md', type: 'blob', sha: 'sha-note' },
        { path: 'content/users/jdoe/a/b.md', type: 'blob', sha: 'sha-spec' },
        { path: 'content/drafts/x.md', type: 'blob', sha: 'sha-draft' },
        { path: 'content/data.yaml', type: 'blob', sha: 'sha-yaml' },
        { path: 'contents/stray.md', type: 'blob', sha: 'sha-stray' },
        { path: 'mirror/homelab/docs/architecture.md', type: 'blob', sha: 'sha-mirror' }
    ]
}, GitHubTreeDTO);

describe('GitSourceAdapter', () => {
    let github: GitHubEndpoint;
    let repositories: GitHubRepositoryService;
    let kb: GitKnowledgeBaseConfig;

    const adapter = (config: GitKnowledgeBaseConfig = kb): GitSourceAdapter => new GitSourceAdapter(
        config,
        repositories,
        github,
        PlatformTest.get<GitDocumentParser>(GitDocumentParser),
        2,
        PlatformTest.get<Logger>(Logger).child('GIT_SOURCE')
    );

    /** What an index run asks for: the branch tip, by the settings `config` alone gives. */
    const changes = async (cursor: string | null, config: GitKnowledgeBaseConfig = kb, signal?: AbortSignal): Promise<SourceChanges> => {
        const git = adapter(config);

        return git.changes(cursor, { revision: await git.head(signal), settings: TestFakes.settings(config), signal });
    };

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        github = PlatformTest.get<GitHubEndpoint>(GitHubEndpoint);
        repositories = PlatformTest.get<GitHubRepositoryService>(GitHubRepositoryService);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;

        vi.spyOn(repositories, 'repository').mockResolvedValue(REPOSITORY);
        vi.spyOn(github, 'getBranch').mockResolvedValue(branch('head'));
        vi.spyOn(github, 'getTree').mockResolvedValue(TREE);
        vi.spyOn(github, 'getBlob').mockImplementation((_repo, sha) => Promise.resolve(Serializer.deserialize({
            sha,
            content: Buffer.from(BLOBS[sha] ?? '').toString('base64'),
            encoding: 'base64'
        }, GitHubBlobDTO)));
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('is writable, through the contents API', () => {
        expect(adapter().writer).toBeInstanceOf(GitSourceWriter);
    });

    it('reads folders as they are', () => {
        expect(adapter().folders).toBeInstanceOf(GitFolderReader);
    });

    it('reads any one file on the branch, indexed or not, or at the commit it is given', async () => {
        expect.assertions(3);

        const get = vi.spyOn(github, 'getContent').mockResolvedValue(Serializer.deserialize({
            type: 'file',
            path: 'README.md',
            sha: 'sha-readme',
            content: Buffer.from('# Conventions\n').toString('base64'),
            encoding: 'base64'
        }, GitHubContentDTO));

        expect(await adapter().file('README.md')).toEqual({ content: '# Conventions\n', version: 'sha-readme' });
        expect(get).toHaveBeenCalledWith(REPOSITORY, 'README.md', 'main', undefined);

        await adapter().file('.ok/config.yml', 'a1b2c3');

        expect(get).toHaveBeenLastCalledWith(REPOSITORY, '.ok/config.yml', 'a1b2c3', undefined);
    });

    it('names the branch tip as its head, the cursor changes would report', async () => {
        expect.assertions(2);

        const signal = new AbortController().signal;

        expect(await adapter().head(signal)).toBe('head');
        expect(github.getBranch).toHaveBeenCalledWith(REPOSITORY, 'main', signal);
    });

    it('forgets the repository when the tip cannot be read, so the next call looks it up again', async () => {
        expect.assertions(2);

        const forget = vi.spyOn(repositories, 'forget');

        vi.mocked(github.getBranch).mockRejectedValue(new RequestError('Server Error', 500, { request: { method: 'GET', url: 'x', headers: {} } }));

        await expect(adapter().head()).rejects.toThrow('Server Error');
        expect(forget).toHaveBeenCalled();
    });

    it('lists the revision it is given, by the roots of its settings', async () => {
        expect.assertions(3);

        vi.mocked(github.getTree).mockResolvedValue(ROOTED_TREE);

        const listed = await adapter().changes(null, { revision: 'a1b2c3', settings: TestFakes.settings(kb, { contentRoot: 'notes/', mirrorRoot: undefined }) });

        expect(github.getBranch).not.toHaveBeenCalled();
        expect(github.getTree).toHaveBeenCalledWith(REPOSITORY, 'a1b2c3', undefined);
        expect(listed.upserts.map((document) => document.externalId)).toEqual(['notes/2026-01-09-note.md']);
    });

    describe('first run', () => {
        it('lists the whole tree at the branch tip and reports a complete snapshot of the included files', async () => {
            expect.assertions(4);

            const listed = await changes(null);

            expect(github.getBranch).toHaveBeenCalledWith(REPOSITORY, 'main', undefined);
            expect(listed.complete).toBe(true);
            expect(listed.cursor).toBe('head');
            expect(listed.upserts.map((document) => document.externalId)).toEqual([
                'content/raw/2026-01-09-note.md',
                'content/work/2026-01-10-x/spec.md',
                'mirror/homelab/docs/architecture.md'
            ]);
        });

        it('builds documents with metadata, computed fields, title, name, date, the blob SHA as version and a link to the indexed commit', async () => {
            expect.assertions(3);

            const { upserts } = await changes(null);
            const [note, spec, mirror] = upserts;

            expect(note).toMatchObject({
                title: null,
                name: '2026-01-09-note',
                date: '2026-10-13',
                url: 'https://github.test/someone/kb/blob/head/content/raw/2026-01-09-note.md',
                version: 'sha-note',
                metadata: { type: 'decision', repos: ['homelab'], date: '2026-10-13' },
                computed: { area: 'raw' }
            });
            expect(spec).toMatchObject({ title: null, date: '2026-10-14', metadata: { status: 'draft' }, computed: { area: 'work' } });
            expect(mirror).toMatchObject({ title: null, name: 'architecture', date: null, metadata: {}, computed: { area: 'homelab' } });
        });

        it('refuses a truncated tree rather than indexing part of it as complete', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'getTree').mockResolvedValue(Serializer.deserialize({ sha: 'head', truncated: true, tree: [] }, GitHubTreeDTO));

            await expect(changes(null)).rejects.toThrow(/truncated/);
        });

        it('starts no further file reads once one read has failed', async () => {
            expect.assertions(2);

            vi.mocked(github.getBlob).mockImplementationOnce(() => Promise.reject(new RequestError('Server Error', 502, { request: { method: 'GET', url: 'x', headers: {} } })));

            await expect(changes(null)).rejects.toThrow('Server Error');
            // Let any worker still running finish what it would do next.
            await new Promise((resolve) => setTimeout(resolve, 20));
            // Two workers: the failed read and at most one other already in flight.
            expect(vi.mocked(github.getBlob).mock.calls.length).toBeLessThanOrEqual(2);
        });

        it('indexes only the content root and the mirror root, skipping each exclude prefix', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'getTree').mockResolvedValue(ROOTED_TREE);

            const listed = await changes(null, { ...kb, git: { ...kb.git, exclude: ['content/drafts/'] } });

            expect(listed.upserts.map((document) => document.externalId)).toEqual([
                'content/users/jdoe/a/b.md',
                'mirror/homelab/docs/architecture.md'
            ]);
        });

        it('computes the area from the configured roots', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'getTree').mockResolvedValue(ROOTED_TREE);

            const listed = await changes(null);

            expect(listed.upserts.map((document) => [document.externalId, document.computed])).toEqual([
                ['content/users/jdoe/a/b.md', { area: 'users' }],
                ['content/drafts/x.md', { area: 'drafts' }],
                ['mirror/homelab/docs/architecture.md', { area: 'homelab' }]
            ]);
        });

        it('indexes only the content root when no mirror root is set', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'getTree').mockResolvedValue(ROOTED_TREE);

            const listed = await changes(null, { ...kb, git: { ...kb.git, mirrorRoot: undefined } });

            expect(listed.upserts.map((document) => document.externalId)).toEqual(['content/users/jdoe/a/b.md', 'content/drafts/x.md']);
        });

        it('uses the configured branch when one is set', async () => {
            expect.assertions(1);

            await changes('head', { ...kb, git: { ...kb.git, branch: 'next' } });

            expect(github.getBranch).toHaveBeenCalledWith(REPOSITORY, 'next', undefined);
        });
    });

    describe('later runs', () => {
        it('reports nothing when the branch has not moved', async () => {
            expect.assertions(1);

            const compareSpy = vi.spyOn(github, 'compare');

            await changes('head');

            expect(compareSpy).not.toHaveBeenCalled();
        });

        it('fetches added and modified files, deletes removed ones, and handles a rename as both', async () => {
            expect.assertions(4);

            vi.spyOn(github, 'compare').mockResolvedValue(compare({
                files: [
                    { filename: 'content/raw/2026-01-09-note.md', status: 'added', sha: 'sha-note' },
                    { filename: 'content/work/2026-01-10-x/spec.md', status: 'modified', sha: 'sha-spec' },
                    { filename: 'content/raw/gone.md', status: 'removed', sha: 'sha-gone' },
                    {
                        filename: 'mirror/homelab/docs/architecture.md',
                        status: 'renamed',
                        sha: 'sha-mirror',
                        previous_filename: 'mirror/homelab/docs/old.md'
                    },
                    { filename: 'README.md', status: 'modified', sha: 'sha-readme' },
                    { filename: 'content/raw/submodule.md', status: 'added', sha: null }
                ]
            }));

            const listed = await changes('base');

            expect(github.compare).toHaveBeenCalledWith(REPOSITORY, 'base', 'head', undefined);
            expect(listed.complete).toBe(false);
            expect(listed.upserts.map((document) => document.externalId)).toEqual([
                'content/raw/2026-01-09-note.md',
                'content/work/2026-01-10-x/spec.md',
                'mirror/homelab/docs/architecture.md'
            ]);
            expect(listed.deletes).toEqual(['content/raw/gone.md', 'mirror/homelab/docs/old.md']);
        });

        it('skips a changed or removed file under an exclude prefix', async () => {
            expect.assertions(2);

            vi.spyOn(github, 'compare').mockResolvedValue(compare({
                files: [
                    { filename: 'content/raw/2026-01-09-note.md', status: 'modified', sha: 'sha-note' },
                    { filename: 'content/.claude/rules/x.md', status: 'modified', sha: 'sha-readme' },
                    { filename: 'content/.github/gone.md', status: 'removed', sha: 'sha-gone' }
                ]
            }));

            const listed = await changes('base', { ...kb, git: { ...kb.git, exclude: ['content/.claude/', 'content/.github/'] } });

            expect(listed.upserts.map((document) => document.externalId)).toEqual(['content/raw/2026-01-09-note.md']);
            expect(listed.deletes).toEqual([]);
        });

        it('skips a changed or removed file outside the roots', async () => {
            expect.assertions(2);

            vi.spyOn(github, 'compare').mockResolvedValue(compare({
                files: [
                    { filename: 'content/users/jdoe/a/b.md', status: 'modified', sha: 'sha-spec' },
                    { filename: 'site/index.md', status: 'modified', sha: 'sha-site' },
                    { filename: 'notes/2026-01-09-note.md', status: 'modified', sha: 'sha-note' },
                    { filename: 'mirror/homelab/gone.md', status: 'removed', sha: 'sha-gone' },
                    { filename: 'site/old.md', status: 'removed', sha: 'sha-gone' }
                ]
            }));

            const listed = await changes('base');

            expect(listed.upserts.map((document) => document.externalId)).toEqual(['content/users/jdoe/a/b.md']);
            expect(listed.deletes).toEqual(['mirror/homelab/gone.md']);
        });

        it('falls back to a complete listing when the indexed commit no longer exists', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'compare').mockRejectedValue(notFound());

            expect((await changes('force-pushed-away')).complete).toBe(true);
        });

        it.each(['diverged', 'behind'])('falls back to a complete listing when history is %s', async (status) => {
            expect.assertions(1);

            vi.spyOn(github, 'compare').mockResolvedValue(compare({ status }));

            expect((await changes('base')).complete).toBe(true);
        });

        it('falls back to a complete listing when the comparison may be cut off at GitHub\'s file limit', async () => {
            expect.assertions(1);

            vi.spyOn(github, 'compare').mockResolvedValue(compare({
                files: Array.from({ length: GITHUB_COMPARE_FILE_LIMIT }, (_, i) => ({ filename: `content/raw/${i}.md`, status: 'added', sha: 'sha-note' }))
            }));

            expect((await changes('base')).complete).toBe(true);
        });

        it('passes on other GitHub errors and forgets the repository so the next run looks it up again', async () => {
            expect.assertions(2);

            const forget = vi.spyOn(repositories, 'forget');

            vi.spyOn(github, 'compare').mockRejectedValue(new RequestError('Server Error', 500, { request: { method: 'GET', url: 'x', headers: {} } }));

            await expect(changes('base')).rejects.toThrow('Server Error');
            expect(forget).toHaveBeenCalled();
        });
    });

    describe('an OKF bundle as the content root, read as it is', () => {
        /** The OKF repo's `acme_retail` example under `content/`, plus the cases it lacks. */
        const bundleFiles = (): Record<string, string> => {
            const bundle = fileURLToPath(new URL('../../test/bundles/acme_retail/', import.meta.url));
            const copied = readdirSync(bundle, { recursive: true, encoding: 'utf-8' })
                .filter((path) => path.endsWith('.md'))
                .map((path) => [`content/${path.split(sep).join('/')}`, readFileSync(join(bundle, path), 'utf-8')]);

            return {
                ...Object.fromEntries(copied),
                'content/README.md': '# How this bundle is kept\n',
                'content/notes/tagged.md': '---\ntype: Note\ntags: finance\n---\n# Tagged\n',
                'content/.drafts/x.md': '---\ntype: Metric\n---\n# Draft\n',
                'content/metrics/.wip.md': '---\ntype: Metric\n---\n# Work in progress\n',
                'mirror/homelab/index.md': '# Homelab docs\n'
            };
        };

        /** The paths a run reads, sorted. */
        const ids = (documents: readonly { externalId: string }[]): string[] => documents.map((document) => document.externalId).sort();

        let files: Record<string, string>;

        beforeEach(() => {
            files = bundleFiles();

            vi.spyOn(github, 'getTree').mockResolvedValue(Serializer.deserialize({
                sha: 'head',
                truncated: false,
                tree: Object.keys(files).sort().map((path) => ({ path, type: 'blob', sha: path }))
            }, GitHubTreeDTO));
            vi.spyOn(github, 'getBlob').mockImplementation((_repo, sha) => Promise.resolve(Serializer.deserialize({
                sha,
                content: Buffer.from(files[sha]).toString('base64'),
                encoding: 'base64'
            }, GitHubBlobDTO)));
        });

        // The filter SQL matches a scalar and a list member alike (DocumentRepository.spec, PostgresSql.spec).
        it('keeps the frontmatter as written: a scalar tags stays a scalar, lifecycle keys pass through', async () => {
            expect.assertions(2);

            const { upserts } = await changes(null);

            expect(upserts.find((document) => document.externalId === 'content/notes/tagged.md')?.metadata).toEqual({ type: 'Note', tags: 'finance' });
            expect(upserts.find((document) => document.externalId === 'content/metrics/gross-margin-legacy.md')?.metadata)
                .toMatchObject({ type: 'Metric', status: 'deprecated', superseded_by: '/metrics/gross-margin.md' });
        });

        it('reads every .md file under the roots, reserved names included: the layout is applied above the source', async () => {
            expect.assertions(1);

            const listed = await changes(null);

            expect(ids(listed.upserts)).toEqual(Object.keys(files).sort());
        });
    });

    describe('roots', () => {
        it('names the settings\' roots and says which one an id lies under', () => {
            expect.assertions(4);

            const git = adapter();
            const settings = TestFakes.settings(kb, { contentRoot: 'content/', mirrorRoot: 'mirror/' });

            expect(git.roots(settings)).toEqual({ [SourceRoot.Content]: 'content/', [SourceRoot.Mirror]: 'mirror/' });
            expect(git.locate('content/a/b.md', settings)).toEqual({ root: SourceRoot.Content, relative: 'a/b.md' });
            expect(git.locate('mirror/x.md', settings)).toEqual({ root: SourceRoot.Mirror, relative: 'x.md' });
            expect(git.locate('other/x.md', settings)).toBeNull();
        });
    });

    describe('repository', () => {
        it('gives the web page of the repository and the configured branch, else the default one', async () => {
            expect.assertions(2);

            await expect(adapter().repository()).resolves.toEqual({ branch: 'main', webUrl: 'https://github.test/someone/kb' });
            await expect(adapter({ ...kb, git: { ...kb.git, branch: 'next' } }).repository()).resolves.toEqual(expect.objectContaining({ branch: 'next' }));
        });
    });

    describe('a run that is stopped', () => {
        it('hands its signal to every GitHub call', async () => {
            expect.assertions(4);

            const stop = new AbortController();
            const { signal } = stop;

            await changes(null, kb, signal);

            expect(github.getBranch).toHaveBeenCalledWith(REPOSITORY, 'main', signal);
            expect(github.getTree).toHaveBeenCalledWith(REPOSITORY, 'head', signal);
            // Blob reads get a signal derived from the run's, so they stop with it.
            const blobSignal = vi.mocked(github.getBlob).mock.calls[0][2];

            expect(blobSignal?.aborted).toBe(false);

            stop.abort();

            expect(blobSignal?.aborted).toBe(true);
        });

        it('stops fetching files once aborted, and throws the reason', async () => {
            expect.assertions(2);

            const stop = new AbortController();
            const reason = new DOMException('The pod is shutting down.', 'AbortError');

            // The first file read stops the run; nothing after it is fetched.
            vi.mocked(github.getBlob).mockImplementationOnce(() => {
                stop.abort(reason);

                return Promise.reject(reason);
            });

            await expect(changes(null, kb, stop.signal)).rejects.toBe(reason);
            // Two workers: each had at most one read in flight when the run stopped.
            expect(vi.mocked(github.getBlob).mock.calls.length).toBeLessThanOrEqual(2);
        });
    });
});
