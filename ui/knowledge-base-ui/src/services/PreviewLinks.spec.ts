import { describe, expect, it } from 'vitest';
import type { GraphEdge } from '../model/GraphEdge.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import { PreviewLinks } from './PreviewLinks.js';

const doc = (kb: string, docId: string, overrides: Partial<GraphNode> = {}): GraphNode => ({
    id: `kb:${kb}/${docId}`,
    kind: 'doc',
    kb,
    docId,
    ...overrides
});

const model = (nodes: GraphNode[], edges: GraphEdge[] = [], contentRoot: string | undefined = 'content/'): GraphModel => ({
    knowledgeBases: [{
        id: 'notes',
        linkId: 'notes',
        level: 'READER',
        source: 'GIT',
        git: { webUrl: 'https://github.com/jdoe/notes', branch: 'main', contentRoot }
    }],
    nodes,
    edges
});

const source = doc('notes', 'content/guides/setup/intro.md');
const sibling = doc('notes', 'content/guides/setup/next step.md');
const parent = doc('notes', 'content/guides/index.md');
const other = doc('recipes', 'content/soup.md');
const graph = model([source, sibling, parent, other]);

const links = new PreviewLinks();

const element = (html: string): Element => {
    const rendered = document.createElement('div');
    rendered.innerHTML = html;
    return rendered;
};

describe('PreviewLinks', () => {
    describe('resolve', () => {
        it('reads a fragment as an anchor', () => {
            expect(links.resolve('#usage', source, graph)).toEqual({ kind: 'anchor' });
        });

        it.each(['https://example.com/a', 'HTTP://example.com', '//example.com/a'])('reads %s as external', href => {
            expect(links.resolve(href, source, graph)).toEqual({ kind: 'external' });
        });

        it.each(['next%20step.md', './next%20step.md?plain=1#usage', '../setup/next%20step.md', '/guides/setup/next%20step.md'])(
            'opens the document %s names',
            href => {
                expect(links.resolve(href, source, graph)).toEqual({ kind: 'document', node: sibling });
            }
        );

        it('goes up a folder for ..', () => {
            expect(links.resolve('../index.md', source, graph)).toEqual({ kind: 'document', node: parent });
        });

        it('opens a document of another knowledge base through a kb link', () => {
            expect(links.resolve('kb:recipes/content/soup.md#salt', source, graph)).toEqual({ kind: 'document', node: other });
        });

        it.each([
            'absent.md',
            '../../../../next%20step.md',
            'folder/',
            '?query',
            'mailto:jdoe@example.com',
            'kb:recipes/content/absent.md',
            '100%.md'
        ])('leaves %s as text', href => {
            expect(links.resolve(href, source, graph)).toEqual({ kind: 'text' });
        });

        it('leaves a path as text in a node without a document id', () => {
            expect(links.resolve('next%20step.md', { ...source, docId: undefined }, graph)).toEqual({ kind: 'text' });
        });

        it('leaves a link to a missing node as text', () => {
            const missing: GraphNode = { id: 'kb:notes/content/guides/gone.md', kind: 'missing', kb: 'notes' };

            expect(links.resolve('../gone.md', source, model([source, missing]))).toEqual({ kind: 'text' });
        });

        it('leaves a link the API reports as outside the mirror as text, though the document is indexed', () => {
            const outside: GraphNode = { id: sibling.id, kind: 'missing', kb: 'notes', reason: 'outside-mirror' };

            expect(links.resolve('next%20step.md', source, model([source, sibling, outside]))).toEqual({ kind: 'text' });
        });

        describe('a / path in a mirrored document', () => {
            const mirrored = doc('notes', 'mirrors/tool/docs/a.md');
            const target = doc('notes', 'mirrors/tool/docs/b.md');
            const edges: GraphEdge[] = [
                { source: parent.id, target: target.id, count: 1 },
                { source: mirrored.id, target: other.id, count: 1 },
                { source: mirrored.id, target: sibling.id, count: 1 },
                { source: mirrored.id, target: 'kb:notes/elsewhere/docs/b.md', count: 1 },
                { source: mirrored.id, target: target.id, count: 1 }
            ];

            it('opens the linked document under a folder that holds the source', () => {
                expect(links.resolve('/docs/b.md', mirrored, model([mirrored, target], edges)))
                    .toEqual({ kind: 'document', node: target });
            });

            it('is text when the graph has no such link', () => {
                expect(links.resolve('/docs/c.md', mirrored, model([mirrored, target], edges))).toEqual({ kind: 'text' });
            });
        });

        it('starts a / path at the repository root without a content root or a known knowledge base', () => {
            expect(links.resolve('/content/soup.md', doc('recipes', 'content/a.md'), graph)).toEqual({ kind: 'document', node: other });
            expect(links.resolve('/content/guides/index.md', source, model([source, parent], [], '')))
                .toEqual({ kind: 'document', node: parent });
        });
    });

    describe('anchorTarget', () => {
        const rendered = element(
            '<h1>Getting started!</h1><h2>Usage</h2><p id="note one">x</p><h3>Usage</h3><h2>Nastavení sítě</h2>'
        );

        it('finds an element by its decoded id', () => {
            expect(links.anchorTarget(rendered, '#note%20one')?.tagName).toBe('P');
        });

        it.each([
            ['#getting-started', 'H1'],
            ['#usage', 'H2'],
            ['#usage-1', 'H3'],
            ['#nastaven%C3%AD-s%C3%ADt%C4%9B', 'H2']
        ])('finds the heading %s names', (href, tag) => {
            expect(links.anchorTarget(rendered, href)?.tagName).toBe(tag);
        });

        it('finds nothing for an unknown or badly encoded anchor', () => {
            expect(links.anchorTarget(rendered, '#absent')).toBeUndefined();
            expect(links.anchorTarget(rendered, '#100%')).toBeUndefined();
        });
    });
});
