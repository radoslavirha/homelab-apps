import { PlatformTest } from '@tsed/platform-http/testing';
import type { Link, Root } from 'mdast';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MarkdownParserService } from './MarkdownParserService.js';

describe('MarkdownParserService', () => {
    let parser: MarkdownParserService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        parser = PlatformTest.get<MarkdownParserService>(MarkdownParserService);
    });
    afterEach(PlatformTest.reset);

    function collect(tree: Root, type: string): unknown[] {
        const found: unknown[] = [];
        const walk = (node: { type: string; children?: unknown[] }): void => {
            if (node.type === type) {
                found.push(node);
            }
            for (const child of node.children ?? []) {
                walk(child as { type: string; children?: unknown[] });
            }
        };
        walk(tree);
        return found;
    }

    it('parses a GFM autolink literal into a link node', () => {
        const tree = parser.parse('See https://example.com/page for details.');

        const links = collect(tree, 'link') as Link[];
        expect(links).toHaveLength(1);
        expect(links[0]?.url).toBe('https://example.com/page');
    });

    it('parses a GFM table into table, tableRow and tableCell nodes', () => {
        const tree = parser.parse(['| a | b |', '| - | - |', '| 1 | 2 |'].join('\n'));

        expect(tree.children[0]?.type).toBe('table');
        expect(collect(tree, 'tableRow')).toHaveLength(2);
        expect(collect(tree, 'tableCell')).toHaveLength(4);
    });
});
