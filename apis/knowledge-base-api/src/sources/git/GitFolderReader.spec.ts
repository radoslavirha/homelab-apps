import { Serializer } from '@radoslavirha/tsed-common';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubBlobDTO } from '../../endpoints/github/dto/GitHubBlobDTO.js';
import { GitHubRepositoryDTO } from '../../endpoints/github/dto/GitHubRepositoryDTO.js';
import { GitHubTreeDTO } from '../../endpoints/github/dto/GitHubTreeDTO.js';
import { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import { ConfigService } from '../../services/ConfigService.js';
import { GitFolderReader } from './GitFolderReader.js';
import { GitHubRepositoryService } from './GitHubRepositoryService.js';

const REPOSITORY = Serializer.deserialize({
    name: 'kb',
    owner: { login: 'someone' },
    default_branch: 'main',
    html_url: 'https://github.test/someone/kb'
}, GitHubRepositoryDTO);

const tree = (truncated: boolean): GitHubTreeDTO => Serializer.deserialize({
    sha: 'head',
    truncated,
    tree: [
        { path: 'content/.agents/skills', type: 'tree', sha: 'sha-dir' },
        { path: 'content/.agents/skills/specs/SKILL.md', type: 'blob', sha: 'sha-skill' },
        { path: 'content/.agents/skills/specs/logo.png', type: 'blob', sha: 'sha-logo' },
        { path: 'content/.agents/skills/vendor', type: 'commit', sha: 'sha-submodule' },
        { path: 'content/.agents/skills-old/SKILL.md', type: 'blob', sha: 'sha-old' },
        { path: 'README.md', type: 'blob', sha: 'sha-readme' }
    ]
}, GitHubTreeDTO);

describe('GitFolderReader', () => {
    let github: GitHubEndpoint;
    let reader: GitFolderReader;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        github = PlatformTest.get<GitHubEndpoint>(GitHubEndpoint);

        const repositories = PlatformTest.get<GitHubRepositoryService>(GitHubRepositoryService);
        const [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;

        vi.spyOn(repositories, 'repository').mockResolvedValue(REPOSITORY);
        reader = new GitFolderReader(kb, repositories, github);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists the files under the folder at the revision asked for, hidden folders included', async () => {
        expect.assertions(2);

        const getTree = vi.spyOn(github, 'getTree').mockResolvedValue(tree(false));

        expect(await reader.list('content/.agents/skills/', 'c1')).toEqual([
            { path: 'content/.agents/skills/specs/SKILL.md', version: 'sha-skill' },
            { path: 'content/.agents/skills/specs/logo.png', version: 'sha-logo' }
        ]);
        expect(getTree).toHaveBeenCalledWith(REPOSITORY, 'c1', undefined);
    });

    it('fails rather than list part of a repository GitHub truncated', async () => {
        expect.assertions(1);

        vi.spyOn(github, 'getTree').mockResolvedValue(tree(true));

        await expect(reader.list('content/.agents/skills/', 'c1')).rejects.toThrow('truncated');
    });

    it('returns a file\'s bytes as they are, not as text', async () => {
        expect.assertions(2);

        const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x00, 0xff]);
        const getBlob = vi.spyOn(github, 'getBlob').mockResolvedValue(Serializer.deserialize({
            sha: 'sha-logo',
            content: bytes.toString('base64'),
            encoding: 'base64'
        }, GitHubBlobDTO));

        expect(await reader.read({ path: 'content/.agents/skills/specs/logo.png', version: 'sha-logo' })).toEqual(bytes);
        expect(getBlob).toHaveBeenCalledWith(REPOSITORY, 'sha-logo', undefined);
    });
});
