import { afterEach, describe, expect, it, vi } from 'vitest';
import { MermaidRenderer } from './MermaidRenderer.js';
import type { PreviewLink } from './PreviewLinks.js';

// Mermaid measures text in a real layout, which jsdom has none of.
const mermaid = vi.hoisted(() => ({ initialize: vi.fn(), render: vi.fn() }));
vi.mock('mermaid', () => ({ default: mermaid }));

const kinds: Record<string, PreviewLink['kind']> = {
    'https://example.com': 'external',
    'other.md': 'document',
    '#usage': 'anchor'
};
const kind = (href: string): PreviewLink['kind'] => kinds[href] ?? 'text';

const guarded = (markup: string): Element => {
    const rendered = document.createElement('div');
    rendered.innerHTML = new MermaidRenderer().guardLinks(markup, kind);
    return rendered;
};

describe('MermaidRenderer', () => {
    afterEach(() => vi.resetAllMocks());

    describe('render', () => {
        it('draws under the strict security level, with dagre and the theme of the scheme', async () => {
            expect.assertions(4);
            mermaid.render.mockResolvedValue({ svg: '<svg viewBox="0 0 640.5 200"></svg>' });
            const renderer = new MermaidRenderer();

            const drawn = await renderer.render('flowchart LR', false);
            await renderer.render('flowchart LR', true);

            expect(drawn).toEqual({ svg: '<svg viewBox="0 0 640.5 200"></svg>', width: 640.5 });
            expect(mermaid.initialize).toHaveBeenNthCalledWith(1, expect.objectContaining({
                startOnLoad: false,
                securityLevel: 'strict',
                suppressErrorRendering: true,
                layout: 'dagre',
                theme: 'dark'
            }));
            expect(mermaid.initialize).toHaveBeenNthCalledWith(2, expect.objectContaining({ theme: 'default' }));
            expect(mermaid.render.mock.calls[0]![0]).not.toBe(mermaid.render.mock.calls[1]![0]);
        });

        it('draws the next diagram after one that cannot be drawn', async () => {
            expect.assertions(2);
            mermaid.render
                .mockRejectedValueOnce(new Error('Parse error'))
                .mockResolvedValueOnce({ svg: '<svg></svg>' });
            const renderer = new MermaidRenderer();

            const broken = renderer.render('nonsense', false);
            const next = renderer.render('flowchart LR', false);

            await expect(broken).rejects.toThrow('Parse error');
            await expect(next).resolves.toEqual({ svg: '<svg></svg>', width: 0 });
        });
    });

    describe('guardLinks', () => {
        it('keeps an external link, opened in a new tab', () => {
            const link = guarded('<svg><a xlink:href="https://example.com"><text>x</text></a></svg>').querySelector('a')!;

            expect(link.getAttribute('xlink:href')).toBe('https://example.com');
            expect(link).toHaveAttribute('target', '_blank');
            expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        });

        it.each(['other.md', '#usage'])('names %s for the preview, as no link of the browser', href => {
            const link = guarded(`<svg><a xlink:href="${href}"><text>x</text></a></svg>`).querySelector('a')!;

            expect(link.hasAttribute('xlink:href')).toBe(false);
            expect(link.hasAttribute('href')).toBe(false);
            expect(link).toHaveAttribute('data-preview-href', href);
            expect(link).toHaveAttribute('role', 'link');
            expect(link).toHaveAttribute('tabindex', '0');
        });

        it('leaves any other link as plain text', () => {
            const link = guarded('<div><a href="/settings">x</a></div>').querySelector('a')!;

            expect(link.hasAttribute('href')).toBe(false);
            expect(link.hasAttribute('data-preview-href')).toBe(false);
        });

        it('holds the rule for an area of an image map', () => {
            const area = guarded('<div><map name="m"><area href="/settings"></map></div>').querySelector('area')!;

            expect(area.hasAttribute('href')).toBe(false);
        });

        it('takes a form apart and keeps what was in it', () => {
            const rendered = guarded('<div><form action="https://example.com"><button>go</button></form></div>');

            expect(rendered.querySelector('form')).toBeNull();
            expect(rendered.querySelector('button')).toHaveTextContent('go');
        });
    });
});
