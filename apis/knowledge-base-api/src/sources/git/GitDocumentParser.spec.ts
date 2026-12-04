import { Serializer } from '@radoslavirha/tsed-common';
import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GitHubRepositoryDTO } from '../../endpoints/github/dto/GitHubRepositoryDTO.js';
import { ChunkingMode } from '../../models/ChunkingMode.enum.js';
import type { GitRootsConfig } from '../../models/config/GitRoots.js';
import { GitDocumentParser } from './GitDocumentParser.js';

const REPOSITORY = Serializer.deserialize({
    name: 'kb',
    owner: { login: 'someone' },
    default_branch: 'main',
    html_url: 'https://github.test/someone/kb'
}, GitHubRepositoryDTO);

const GIT: GitRootsConfig = { contentRoot: 'content/', mirrorRoot: 'generated/copies/' };

describe('GitDocumentParser', () => {
    let parser: GitDocumentParser;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        parser = PlatformTest.get<GitDocumentParser>(GitDocumentParser);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('computed fields', () => {
        it('takes metadata from the frontmatter as written, and the computed area from the path', () => {
            const document = parser.parse('content/notes/a.md', '---\ntype: decision\nrepos: [homelab]\n---\n# A\n', 'b1', 'c1', REPOSITORY, GIT);

            expect(document.metadata).toEqual({ type: 'decision', repos: ['homelab'] });
            expect(document.computed).toEqual({ area: 'notes' });
            expect(document).toEqual(expect.objectContaining({ externalId: 'content/notes/a.md', version: 'b1', content: '---\ntype: decision\nrepos: [homelab]\n---\n# A\n' }));
        });

        it('keeps a frontmatter area and repos as written, beside the computed ones', () => {
            const document = parser.parse('generated/copies/homelab/docs/a.md', '---\narea: x\nrepos: [toolkit-hub]\n---\n# A\n', 'b1', 'c1', REPOSITORY, GIT);

            expect(document.metadata).toEqual({ area: 'x', repos: ['toolkit-hub'] });
            expect(document.computed).toEqual({ area: 'copies', repos: ['homelab'] });
        });

        it('computes the area from the first folder inside the content root, at any depth', () => {
            expect(parser.parse('content/users/jdoe/a/b.md', '# B', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({ area: 'users' });
        });

        it('computes no area for a file directly in the content root', () => {
            expect(parser.parse('content/index.md', '# I', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({});
        });

        it('computes repos from the folder under the configured mirror root, the area from its last folder', () => {
            expect(parser.parse('generated/copies/homelab/docs/a.md', '# A', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({ area: 'copies', repos: ['homelab'] });
            expect(parser.parse('generated/copies/a.md', '# A', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({ area: 'copies' });
        });

        it('does not treat a literal mirror/ folder as the mirror root', () => {
            expect(parser.parse('content/mirror/homelab/a.md', '# A', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({ area: 'mirror' });
        });

        it('computes nothing for a path under neither root', () => {
            expect(parser.parse('README.md', '# R', 'b1', 'c1', REPOSITORY, GIT).computed).toEqual({});
        });
    });

    it('titles a document by its title field, else its H1, else its file name', () => {
        expect(parser.parse('content/raw/a.md', '---\ntitle: Field\n---\n# Heading\n', 'b1', 'c1', REPOSITORY, GIT).title).toBe('Field');
        expect(parser.parse('content/raw/a.md', '---\ntitle: "  "\n---\n# Heading\n', 'b1', 'c1', REPOSITORY, GIT).title).toBe('Heading');
        expect(parser.parse('content/raw/a.md', '# Heading\n', 'b1', 'c1', REPOSITORY, GIT).title).toBe('Heading');
        expect(parser.parse('content/raw/some-note.md', 'text', 'b1', 'c1', REPOSITORY, GIT).title).toBe('some-note');
    });

    it('dates a note by date and a spec by created, and ignores a date that is not a calendar date', () => {
        expect(parser.parse('content/raw/a.md', '---\ndate: 2026-01-01\n---\n', 'b1', 'c1', REPOSITORY, GIT).date).toBe('2026-01-01');
        expect(parser.parse('content/work/a/spec.md', '---\ncreated: 2026-01-02\n---\n', 'b1', 'c1', REPOSITORY, GIT).date).toBe('2026-01-02');
        expect(parser.parse('content/raw/a.md', '---\ndate: 2026-02-30\n---\n', 'b1', 'c1', REPOSITORY, GIT).date).toBeNull();
    });

    it('links to the file at the indexed commit, path segments encoded', () => {
        expect(parser.parse('content/raw/a b#c.md', 'x', 'b1', 'abc', REPOSITORY, GIT).url).toBe('https://github.test/someone/kb/blob/abc/content/raw/a%20b%23c.md');
    });

    it('asks for one chunk per entry for a docs history', () => {
        expect(parser.parse('generated/copies/homelab/_history.md', '# h', 'b1', 'c1', REPOSITORY, GIT).chunking).toBe(ChunkingMode.Entries);
        expect(parser.parse('content/raw/a.md', '# a', 'b1', 'c1', REPOSITORY, GIT).chunking).toBeUndefined();
    });

    it('indexes a document with a broken header without its metadata, and says so', () => {
        const warn = vi.spyOn((parser as unknown as { log: BaseLogger }).log, 'warn');
        const document = parser.parse('content/raw/a.md', '---\nrepos: [unclosed\n---\n# A\n', 'b1', 'c1', REPOSITORY, GIT);

        expect(document.metadata).toEqual({});
        expect(document.computed).toEqual({ area: 'raw' });
        expect(warn).toHaveBeenCalledWith('Frontmatter ignored.', expect.objectContaining({ path: 'content/raw/a.md' }));
    });
});
