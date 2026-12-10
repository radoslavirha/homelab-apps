import { describe, expect, it } from 'vitest';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import { OpenKnowledgeLinks } from './OpenKnowledgeLinks.js';

const kb = (overrides: Partial<KnowledgeBase> = {}): KnowledgeBase => ({
    id: 'development',
    linkId: 'development',
    level: 'READER',
    repository: 'jdoe/development-kb',
    branch: 'main',
    contentRoot: 'content/',
    webUrl: 'https://github.com/jdoe/development-kb',
    ...overrides
});

const doc = (overrides: Partial<GraphNode> = {}): GraphNode => ({
    id: 'kb:development/content/specs/x/spec.md',
    kind: 'doc',
    kb: 'development',
    docId: 'content/specs/x/spec.md',
    path: 'content/specs/x/spec.md',
    ...overrides
});

const links = new OpenKnowledgeLinks();

describe('OpenKnowledgeLinks', () => {
    describe('github', () => {
        it('builds the blob URL from the web URL, branch and path', () => {
            expect(links.github(kb(), doc())).toBe('https://github.com/jdoe/development-kb/blob/main/content/specs/x/spec.md');
        });

        it('encodes each segment but keeps the slashes', () => {
            expect(links.github(kb({ branch: 'feature/a b', webUrl: 'https://github.com/jdoe/kb/' }), doc({ path: 'content/a b#1.md' })))
                .toBe('https://github.com/jdoe/kb/blob/feature/a%20b/content/a%20b%231.md');
        });

        it.each([
            ['no knowledge base', undefined, doc()],
            ['no web URL', kb({ webUrl: undefined }), doc()],
            ['no branch', kb({ branch: undefined }), doc()],
            ['no path', kb(), doc({ path: undefined })],
            ['a missing node', kb(), doc({ kind: 'missing' })]
        ])('is unset with %s', (_case, knowledgeBase, node) => {
            expect(links.github(knowledgeBase, node)).toBeUndefined();
        });
    });

    describe('share', () => {
        it('wraps the encoded GitHub URL in the share route', () => {
            expect(links.share(kb(), doc())).toBe(
                'openknowledge://share?url=https%3A%2F%2Fgithub.com%2Fjdoe%2Fdevelopment-kb%2Fblob%2Fmain%2Fcontent%2Fspecs%2Fx%2Fspec.md'
            );
        });

        it('is unset without a GitHub URL', () => {
            expect(links.share(kb({ webUrl: undefined }), doc())).toBeUndefined();
        });
    });

    describe('local', () => {
        it('names the folder and the path under the content root, without .md', () => {
            expect(links.local('/home/jdoe/src/development-kb', kb(), doc())).toBe(
                'openknowledge://open?project=%2Fhome%2Fjdoe%2Fsrc%2Fdevelopment-kb&doc=specs%2Fx%2Fspec'
            );
        });

        it.each(['content', './content/', 'content//'])('reads the content root %s as content', root => {
            expect(links.local('/kb', kb({ contentRoot: root }), doc())).toBe('openknowledge://open?project=%2Fkb&doc=specs%2Fx%2Fspec');
        });

        it.each([undefined, '', '.', '/'])('takes the whole repository for the content root %s', root => {
            expect(links.local('/kb', kb({ contentRoot: root }), doc())).toBe('openknowledge://open?project=%2Fkb&doc=content%2Fspecs%2Fx%2Fspec');
        });

        it('is unset for a file outside the content root', () => {
            expect(links.local('/kb', kb(), doc({ path: 'contentious/a.md' }))).toBeUndefined();
        });

        it('is unset for a blank folder, a missing node or no knowledge base', () => {
            expect(links.local('  ', kb(), doc())).toBeUndefined();
            expect(links.local('/kb', kb(), doc({ kind: 'missing', path: undefined }))).toBeUndefined();
            expect(links.local('/kb', undefined, doc())).toBeUndefined();
        });
    });

    describe('open', () => {
        it('takes the share route when no folder is set', () => {
            expect(links.open(kb(), doc())).toBe(links.share(kb(), doc()));
        });

        it('takes the local route when a folder is set', () => {
            expect(links.open(kb(), doc(), '/kb')).toBe('openknowledge://open?project=%2Fkb&doc=specs%2Fx%2Fspec');
        });

        it('falls back to the share route for a file outside the content root', () => {
            const outside = doc({ path: 'README.md' });
            expect(links.open(kb(), outside, '/kb')).toBe(links.share(kb(), outside));
        });

        it('is unset for a hidden node', () => {
            expect(links.open(undefined, { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }, '/kb')).toBeUndefined();
        });
    });
});
