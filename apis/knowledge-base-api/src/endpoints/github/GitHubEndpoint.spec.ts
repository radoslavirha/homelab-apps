import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Serializer } from '@radoslavirha/tsed-common';
import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { Octokit, RequestError } from 'octokit';
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import type { GitHubAppConfig } from '../../models/config/GitHubAppConfig.js';
import type { GitHubTokenConfig } from '../../models/config/GitHubTokenConfig.js';
import { ConfigService } from '../../services/ConfigService.js';
import { GitHubBlobDTO } from './dto/GitHubBlobDTO.js';
import { GitHubBranchDTO } from './dto/GitHubBranchDTO.js';
import { GitHubCompareDTO } from './dto/GitHubCompareDTO.js';
import { GitHubCompareStatusDTO } from './dto/GitHubCompareStatusDTO.enum.js';
import { GitHubContentCommitDTO } from './dto/GitHubContentCommitDTO.js';
import { GitHubContentDeleteRequestDTO } from './dto/GitHubContentDeleteRequestDTO.js';
import { GitHubContentDTO } from './dto/GitHubContentDTO.js';
import { GitHubContentPutRequestDTO } from './dto/GitHubContentPutRequestDTO.js';
import { GitHubContentTypeDTO } from './dto/GitHubContentTypeDTO.enum.js';
import { GitHubFileStatusDTO } from './dto/GitHubFileStatusDTO.enum.js';
import { GitHubRepositoryDTO } from './dto/GitHubRepositoryDTO.js';
import { GitHubTreeDTO } from './dto/GitHubTreeDTO.js';
import { GitHubTreeEntryTypeDTO } from './dto/GitHubTreeEntryTypeDTO.enum.js';
import { GitHubEndpoint, SEND_ONCE } from './GitHubEndpoint.js';

const octokit = {
    rest: {
        repos: { getBranch: vi.fn(), compareCommitsWithBasehead: vi.fn(), getContent: vi.fn(), createOrUpdateFileContents: vi.fn(), deleteFile: vi.fn() },
        git: { getTree: vi.fn(), getBlob: vi.fn() }
    }
};
const otherOctokit = { rest: { repos: { getBranch: vi.fn() } } };
const appOptions: unknown[] = [];
const INSTALLED = { owner: { login: 'someone', id: 1 }, name: 'kb', default_branch: 'main', html_url: 'https://github.test/someone/kb', private: true };
const OTHER_CLIENT_ID = 'Iv-other-client-id';
const OTHER_INSTALLED = { ...INSTALLED, name: 'other-kb', html_url: 'https://github.test/someone/other-kb' };
/** What the App's installations list, when a test sets it; otherwise one repository per App. */
let listing: (() => AsyncGenerator<{ octokit: unknown; repository: unknown }>) | undefined;

vi.mock('octokit', async (importOriginal) => {
    const original = await importOriginal<typeof import('octokit')>();

    return {
        ...original,
        App: vi.fn().mockImplementation(function (options: { appId: string }) {
            appOptions.push(options);

            return {
                eachRepository: {
                    iterator: async function* () {
                        if (listing !== undefined) {
                            yield* listing();

                            return;
                        }

                        yield options.appId === OTHER_CLIENT_ID
                            ? { octokit: otherOctokit, repository: OTHER_INSTALLED }
                            : { octokit, repository: INSTALLED };
                    }
                }
            };
        })
    };
});

const requestError = (status: number): RequestError => new RequestError('x', status, { request: { method: 'PUT', url: 'x', headers: {} } });

describe('GitHubEndpoint.isWriteRefusal', () => {
    it('is a 404, 409 or 422 from GitHub, nothing else', () => {
        expect([404, 409, 422].map((status) => GitHubEndpoint.isWriteRefusal(requestError(status)))).toEqual([true, true, true]);
        expect(GitHubEndpoint.isWriteRefusal(requestError(500))).toBe(false);
        expect(GitHubEndpoint.isWriteRefusal(new Error('network'))).toBe(false);
    });
});

describe('GitHubEndpoint', () => {
    let github: GitHubEndpoint;
    let app: GitHubAppConfig;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        vi.clearAllMocks();
        appOptions.length = 0;
        listing = undefined;
        github = PlatformTest.get<GitHubEndpoint>(GitHubEndpoint);
        app = PlatformTest.get<ConfigService>(ConfigService).config.github as GitHubAppConfig;
    });
    afterEach(PlatformTest.reset);

    it('signs as the App with the configured client ID and key', async () => {
        expect.assertions(1);

        await github.listRepositories(app);

        expect(appOptions[0]).toMatchObject({ appId: 'Iv-test-client-id', privateKey: 'not-a-real-key' });
    });

    it('gives every request of the App a per-attempt deadline through its fetch', async () => {
        expect.assertions(1);

        const defaults = vi.spyOn(Octokit, 'defaults');

        await github.listRepositories(app);

        expect(defaults).toHaveBeenCalledWith(expect.objectContaining({ request: { fetch: expect.any(Function) } }));
    });

    describe('retries, with the client options it builds', () => {
        const PUT_CONTENT = 'PUT /repos/{owner}/{repo}/contents/{path}';
        const PUT_PARAMS = { owner: 'someone', repo: 'kb', path: 'raw/a.md', message: 'm', content: 'YQ==', sha: 'stale' };
        const GET_BLOB = 'GET /repos/{owner}/{repo}/git/blobs/{file_sha}';
        const GET_BLOB_PARAMS = { owner: 'someone', repo: 'kb', file_sha: 'abc' };
        const reply = (status: number): Response => new Response(JSON.stringify({ message: 'x' }), { status, headers: { 'content-type': 'application/json' } });

        /** An Octokit with the endpoint's options and `retries` as configured, answering through `fetch`. */
        const clientWith = async (retries: number, fetch: typeof globalThis.fetch): Promise<Octokit> => {
            const defaults = vi.spyOn(Octokit, 'defaults');

            await github.listRepositories({ ...app, retries });

            const [options] = defaults.mock.calls[0];

            return new Octokit({ ...options, request: { fetch } });
        };

        it('never retries a 409, so a stale version is refused at once', async () => {
            expect.assertions(2);

            const fetch = vi.fn<typeof globalThis.fetch>().mockImplementation(async () => reply(409));
            const client = await clientWith(3, fetch);

            await expect(client.request(PUT_CONTENT, PUT_PARAMS)).rejects.toMatchObject({ status: 409 });
            expect(fetch).toHaveBeenCalledOnce();
        });

        it('still retries a server error on a read', async () => {
            expect.assertions(2);

            const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(reply(502)).mockResolvedValueOnce(reply(200));
            const client = await clientWith(1, fetch);

            await expect(client.request(GET_BLOB, GET_BLOB_PARAMS)).resolves.toMatchObject({ status: 200 });
            expect(fetch).toHaveBeenCalledTimes(2);
        });

        it('sends a contents write once: a 5xx or timeout may come after GitHub committed it', async () => {
            expect.assertions(2);

            // The first PUT commits and its answer is a 502; a replay with the same sha finds a new blob → 409.
            const fetch = vi.fn<typeof globalThis.fetch>().mockResolvedValueOnce(reply(502)).mockResolvedValueOnce(reply(409));
            const client = await clientWith(3, fetch);

            await expect(client.request(PUT_CONTENT, { ...PUT_PARAMS, request: SEND_ONCE })).rejects.toMatchObject({ status: 502 });
            expect(fetch).toHaveBeenCalledOnce();
        });
    });

    it('deserializes the repositories the installations can read', async () => {
        expect.assertions(2);

        const [repository] = await github.listRepositories(app);

        expect(repository).toBeInstanceOf(GitHubRepositoryDTO);
        expect(repository).toMatchObject({ name: 'kb', owner: { login: 'someone' }, defaultBranch: 'main', htmlUrl: 'https://github.test/someone/kb' });
    });

    describe('with two Apps', () => {
        const BRANCH = { data: { name: 'main', commit: { sha: 'abc', url: 'x' }, protected: false } };
        let other: GitHubAppConfig;

        beforeEach(() => {
            other = { ...app, clientId: OTHER_CLIENT_ID, privateKey: { source: 'value', value: 'other-key' } };
            octokit.rest.repos.getBranch.mockResolvedValue(BRANCH);
            otherOctokit.rest.repos.getBranch.mockResolvedValue(BRANCH);
        });

        it('signs as each App with its own key, building each once', async () => {
            expect.assertions(1);

            await github.listRepositories(app);
            await github.listRepositories(other);
            await github.listRepositories(app);

            expect(appOptions).toEqual([
                expect.objectContaining({ appId: app.clientId, privateKey: 'not-a-real-key' }),
                expect.objectContaining({ appId: OTHER_CLIENT_ID, privateKey: 'other-key' })
            ]);
        });

        it('calls a repository as the App that listed it', async () => {
            expect.assertions(2);

            const [repository] = await github.listRepositories(app);
            const [otherRepository] = await github.listRepositories(other);

            await github.getBranch(otherRepository, 'main');
            expect(octokit.rest.repos.getBranch).not.toHaveBeenCalled();

            await github.getBranch(repository, 'main');
            expect(octokit.rest.repos.getBranch).toHaveBeenCalledOnce();
        });

        it('keeps the other App\'s clients when one App lists again', async () => {
            expect.assertions(1);

            const [otherRepository] = await github.listRepositories(other);

            await github.listRepositories(app);
            await github.getBranch(otherRepository, 'main');

            expect(otherOctokit.rest.repos.getBranch).toHaveBeenCalledOnce();
        });
    });

    describe('with two repositories on one App', () => {
        const BRANCH = { data: { name: 'main', commit: { sha: 'abc', url: 'x' }, protected: false } };
        const FIRST = { octokit, repository: INSTALLED };
        const SECOND = { octokit: otherOctokit, repository: OTHER_INSTALLED };
        let first: GitHubRepositoryDTO;
        let second: GitHubRepositoryDTO;

        beforeEach(async () => {
            octokit.rest.repos.getBranch.mockResolvedValue(BRANCH);
            otherOctokit.rest.repos.getBranch.mockResolvedValue(BRANCH);
            listing = async function* () {
                yield FIRST;
                yield SECOND;
            };
            [first, second] = await github.listRepositories(app);
        });

        it('keeps a client for each', async () => {
            expect.assertions(2);

            await github.getBranch(first, 'main');
            await github.getBranch(second, 'main');

            expect(octokit.rest.repos.getBranch).toHaveBeenCalledOnce();
            expect(otherOctokit.rest.repos.getBranch).toHaveBeenCalledOnce();
        });

        it('keeps the other repository\'s client while a listing is running', async () => {
            expect.assertions(1);

            let finish = (): void => undefined;
            const held = new Promise<void>((resolve) => {
                finish = resolve;
            });

            listing = async function* () {
                yield FIRST;
                await held;
                yield SECOND;
            };

            const rediscovery = github.listRepositories(app);

            await new Promise((resolve) => setTimeout(resolve, 0));
            await github.getBranch(second, 'main');
            expect(otherOctokit.rest.repos.getBranch).toHaveBeenCalledOnce();

            finish();
            await rediscovery;
        });

        it('keeps both clients when a listing fails partway', async () => {
            expect.assertions(3);

            listing = async function* () {
                yield FIRST;
                throw new Error('GitHub down');
            };

            await expect(github.listRepositories(app)).rejects.toThrow('GitHub down');
            await github.getBranch(first, 'main');
            await github.getBranch(second, 'main');

            expect(octokit.rest.repos.getBranch).toHaveBeenCalledOnce();
            expect(otherOctokit.rest.repos.getBranch).toHaveBeenCalledOnce();
        });

        it('moves to the clients of the listing that succeeded', async () => {
            expect.assertions(1);

            const newer = { rest: { repos: { getBranch: vi.fn().mockResolvedValue(BRANCH) } } };

            listing = async function* () {
                yield FIRST;
                yield { ...SECOND, octokit: newer };
            };
            await github.listRepositories(app);
            await github.getBranch(second, 'main');

            expect(newer.rest.repos.getBranch).toHaveBeenCalledOnce();
        });

        it('drops the client of a repository the App no longer covers, and only its own', async () => {
            expect.assertions(2);

            const other = { ...app, clientId: OTHER_CLIENT_ID };
            const elsewhere = { octokit: otherOctokit, repository: { ...INSTALLED, name: 'elsewhere' } };

            listing = async function* () {
                yield elsewhere;
            };

            const [kept] = await github.listRepositories(other);

            listing = async function* () {
                yield FIRST;
            };
            await github.listRepositories(app);
            await github.getBranch(kept, 'main');

            await expect(github.getBranch(second, 'main')).rejects.toThrow(/list repositories first/);
            expect(otherOctokit.rest.repos.getBranch).toHaveBeenCalledOnce();
        });
    });

    describe('with a token', () => {
        const json = (status: number, body: unknown): Response => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
        const BRANCH = { name: 'main', commit: { sha: 'abc', url: 'x' }, protected: false };
        let fetch: MockInstance<typeof globalThis.fetch>;
        let token: GitHubTokenConfig;
        let dir: string;

        /** The URL and `authorization` header of the `n`th request. */
        const sent = (n: number): { url: string; authorization: string | null } => {
            const [input, init] = fetch.mock.calls[n];

            return { url: String(input), authorization: new Headers(init?.headers).get('authorization') };
        };

        beforeEach(() => {
            dir = mkdtempSync(join(tmpdir(), 'kb-token-'));
            token = { type: 'token', token: { source: 'value', value: 'test-token-not-real' }, baseUrl: app.baseUrl, timeoutMs: 1000, retries: 0 };
            fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) =>
                String(input).endsWith('/branches/main') ? json(200, BRANCH) : json(200, { ...INSTALLED, id: 7, full_name: 'someone/kb' }));
        });
        afterEach(() => {
            fetch.mockRestore();
            rmSync(dir, { recursive: true, force: true });
        });

        it('reads the configured repository with the token, at the configured base URL', async () => {
            expect.assertions(3);

            const repository = await github.getRepository(token, 'someone/kb');

            expect(repository).toBeInstanceOf(GitHubRepositoryDTO);
            expect(repository).toEqual(Serializer.deserialize(INSTALLED, GitHubRepositoryDTO));
            expect(sent(0)).toEqual({ url: 'https://api.github.test/repos/someone/kb', authorization: 'token test-token-not-real' });
        });

        it('calls the repository with the token client it registered, not an App\'s', async () => {
            expect.assertions(3);

            const repository = await github.getRepository(token, 'someone/kb');
            const branch = await github.getBranch(repository, 'main');

            expect(branch.commit.sha).toBe('abc');
            expect(sent(1)).toEqual({ url: 'https://api.github.test/repos/someone/kb/branches/main', authorization: 'token test-token-not-real' });
            expect(appOptions).toEqual([]);
        });

        it('reads the token from its file without the trailing newline, again on every discovery', async () => {
            expect.assertions(2);

            const path = join(dir, 'github-token');
            const fromFile: GitHubTokenConfig = { ...token, token: { source: 'file', path } };

            writeFileSync(path, 'first-token\n');
            await github.getRepository(fromFile, 'someone/kb');
            writeFileSync(path, 'rotated-token\n');
            await github.getRepository(fromFile, 'someone/kb');

            expect(sent(0).authorization).toBe('token first-token');
            expect(sent(1).authorization).toBe('token rotated-token');
        });

        it('keeps the earlier client when GitHub refuses a rediscovery', async () => {
            expect.assertions(2);

            const repository = await github.getRepository(token, 'someone/kb');

            fetch.mockResolvedValueOnce(json(404, { message: 'Not Found' }));
            await expect(github.getRepository({ ...token, token: { source: 'value', value: 'revoked' } }, 'someone/kb')).rejects.toMatchObject({ status: 404 });
            await github.getBranch(repository, 'main');

            expect(sent(2).authorization).toBe('token test-token-not-real');
        });

        it('never retries a 409 on the token client either', async () => {
            expect.assertions(2);

            const repository = await github.getRepository({ ...token, retries: 3 }, 'someone/kb');

            fetch.mockResolvedValue(json(409, { message: 'x' }));

            await expect(github.deleteContent(repository, 'raw/a.md', CommonUtils.buildModelStrict(GitHubContentDeleteRequestDTO, { message: 'm', sha: 'stale', branch: 'main' })))
                .rejects.toMatchObject({ status: 409 });
            expect(fetch).toHaveBeenCalledTimes(2);
        });
    });

    it('refuses to call a repository it has not listed', async () => {
        expect.assertions(1);

        const unlisted = Serializer.deserialize({ ...INSTALLED, name: 'other' }, GitHubRepositoryDTO);

        await expect(github.getBranch(unlisted, 'main')).rejects.toThrow(/list repositories first/);
    });

    describe('after listing', () => {
        let repository: GitHubRepositoryDTO;

        beforeEach(async () => {
            [repository] = await github.listRepositories(app);
        });

        it('reads a branch', async () => {
            expect.assertions(3);

            octokit.rest.repos.getBranch.mockResolvedValue({ data: { name: 'main', commit: { sha: 'abc', url: 'x' }, protected: false } });

            const branch = await github.getBranch(repository, 'main');

            expect(branch).toBeInstanceOf(GitHubBranchDTO);
            expect(branch.commit.sha).toBe('abc');
            expect(octokit.rest.repos.getBranch).toHaveBeenCalledWith(expect.objectContaining({ owner: 'someone', repo: 'kb', branch: 'main' }));
        });

        it('hands the caller\'s signal to the request, so a stopped run cancels it', async () => {
            expect.assertions(1);

            const { signal } = new AbortController();

            octokit.rest.git.getBlob.mockResolvedValue({ data: { sha: 'b', content: '', encoding: 'base64', size: 0 } });
            await github.getBlob(repository, 'b', signal);

            expect(octokit.rest.git.getBlob).toHaveBeenCalledWith(expect.objectContaining({ file_sha: 'b', request: { signal } }));
        });

        it('asks for one commit per page, since the file list comes whole on page one', async () => {
            expect.assertions(3);

            octokit.rest.repos.compareCommitsWithBasehead.mockResolvedValue({
                data: {
                    status: 'ahead',
                    ahead_by: 2,
                    files: [
                        { filename: 'raw/a.md', status: 'added', sha: 's1', additions: 1 },
                        { filename: 'raw/b.md', status: 'renamed', sha: 's2', previous_filename: 'raw/old.md' },
                        { filename: 'sub', status: 'added', sha: null }
                    ]
                }
            });

            const comparison = await github.compare(repository, 'base', 'head');

            expect(comparison).toBeInstanceOf(GitHubCompareDTO);
            expect(comparison).toMatchObject({
                status: GitHubCompareStatusDTO.Ahead,
                files: [
                    { filename: 'raw/a.md', status: GitHubFileStatusDTO.Added, sha: 's1' },
                    { filename: 'raw/b.md', status: GitHubFileStatusDTO.Renamed, sha: 's2', previousFilename: 'raw/old.md' },
                    { filename: 'sub', status: GitHubFileStatusDTO.Added, sha: null }
                ]
            });
            expect(octokit.rest.repos.compareCommitsWithBasehead).toHaveBeenCalledWith(
                expect.objectContaining({ basehead: 'base...head', per_page: 1 })
            );
        });

        it('lists a tree recursively', async () => {
            expect.assertions(3);

            octokit.rest.git.getTree.mockResolvedValue({
                data: { sha: 'head', truncated: false, tree: [{ path: 'raw/a.md', type: 'blob', sha: 'b', mode: '100644' }] }
            });

            const tree = await github.getTree(repository, 'head');

            expect(tree).toBeInstanceOf(GitHubTreeDTO);
            expect(tree.tree).toEqual([expect.objectContaining({ path: 'raw/a.md', type: GitHubTreeEntryTypeDTO.Blob, sha: 'b' })]);
            expect(octokit.rest.git.getTree).toHaveBeenCalledWith(expect.objectContaining({ tree_sha: 'head', recursive: 'true' }));
        });

        it('reads a blob', async () => {
            expect.assertions(2);

            octokit.rest.git.getBlob.mockResolvedValue({ data: { sha: 'b', content: 'IyBUaXRsZQ==', encoding: 'base64', size: 7 } });

            const blob = await github.getBlob(repository, 'b');

            expect(blob).toBeInstanceOf(GitHubBlobDTO);
            expect(blob).toMatchObject({ sha: 'b', content: 'IyBUaXRsZQ==', encoding: 'base64' });
        });

        it('reads a file at a branch or commit, with its blob SHA, passing the abort signal on', async () => {
            expect.assertions(3);

            const signal = new AbortController().signal;

            octokit.rest.repos.getContent.mockResolvedValue({
                data: { type: 'file', path: 'raw/a.md', sha: 'blob', size: 7, content: 'IyBUaXRsZQ==\n', encoding: 'base64', html_url: 'x' }
            });

            const file = await github.getContent(repository, 'raw/a.md', 'main', signal);

            expect(file).toBeInstanceOf(GitHubContentDTO);
            expect(file).toEqual(expect.objectContaining({ type: GitHubContentTypeDTO.File, path: 'raw/a.md', sha: 'blob', encoding: 'base64' }));
            expect(octokit.rest.repos.getContent).toHaveBeenCalledWith({ owner: 'someone', repo: 'kb', path: 'raw/a.md', ref: 'main', request: { signal } });
        });

        it('writes a file with the serialized request, sha only when replacing', async () => {
            expect.assertions(4);

            octokit.rest.repos.createOrUpdateFileContents.mockResolvedValue({
                data: { content: { path: 'raw/a.md', sha: 'new-blob', size: 3 }, commit: { sha: 'commit', message: 'm' } }
            });

            const create = CommonUtils.buildModelPartial(GitHubContentPutRequestDTO, { message: 'm', content: 'YQ==', branch: 'main' });
            const result = await github.putContent(repository, 'raw/a.md', create);

            await github.putContent(repository, 'raw/a.md', CommonUtils.buildModelStrict(GitHubContentPutRequestDTO, { message: 'm', content: 'YQ==', branch: 'main', sha: 'old-blob' }));

            expect(result).toBeInstanceOf(GitHubContentCommitDTO);
            expect(result).toMatchObject({ content: { path: 'raw/a.md', sha: 'new-blob' }, commit: { sha: 'commit' } });
            expect(octokit.rest.repos.createOrUpdateFileContents).toHaveBeenNthCalledWith(1, { owner: 'someone', repo: 'kb', path: 'raw/a.md', message: 'm', content: 'YQ==', branch: 'main', request: { retries: 0 } });
            expect(octokit.rest.repos.createOrUpdateFileContents).toHaveBeenNthCalledWith(2, expect.objectContaining({ sha: 'old-blob' }));
        });

        it('deletes a file at its blob SHA, and reads a null content back', async () => {
            expect.assertions(2);

            octokit.rest.repos.deleteFile.mockResolvedValue({ data: { content: null, commit: { sha: 'commit', message: 'm' } } });

            const result = await github.deleteContent(
                repository,
                'raw/a.md',
                CommonUtils.buildModelStrict(GitHubContentDeleteRequestDTO, { message: 'm', sha: 'blob', branch: 'main' })
            );

            expect(result).toMatchObject({ content: null, commit: { sha: 'commit' } });
            expect(octokit.rest.repos.deleteFile).toHaveBeenCalledWith({ owner: 'someone', repo: 'kb', path: 'raw/a.md', message: 'm', sha: 'blob', branch: 'main', request: { retries: 0 } });
        });
    });
});
