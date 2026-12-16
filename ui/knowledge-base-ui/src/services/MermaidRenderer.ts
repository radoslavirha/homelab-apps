import type { Mermaid } from 'mermaid';
import type { PreviewLink } from './PreviewLinks.js';

/** A drawn diagram: the SVG markup and its natural width in pixels. */
export interface DrawnDiagram {
    readonly svg: string;
    readonly width: number;
}

/**
 * Draws mermaid source to SVG. The library is fetched on the first diagram, so a document without
 * one costs nothing. Its configuration is global, so diagrams are drawn one at a time.
 */
export class MermaidRenderer {
    private static readonly VIEW_BOX = /viewBox="\S+ \S+ ([\d.]+) [\d.]+"/;

    private library?: Promise<Mermaid>;
    private queue: Promise<unknown> = Promise.resolve();
    private count = 0;

    public render(source: string, light: boolean): Promise<DrawnDiagram> {
        const drawn = this.queue.then(() => this.draw(source, light));
        this.queue = drawn.catch(() => undefined);
        return drawn;
    }

    private async draw(source: string, light: boolean): Promise<DrawnDiagram> {
        const mermaid = await this.load();
        mermaid.initialize({
            startOnLoad: false,
            securityLevel: 'strict',
            // A broken diagram rejects; without this mermaid also appends its own error picture to the page.
            suppressErrorRendering: true,
            theme: light ? 'default' : 'dark',
            // Mermaid's own default since 12 is ELK. Dagre is what the OpenKnowledge editor, where these
            // documents are written, lays out with.
            layout: 'dagre'
        });
        this.count += 1;
        const { svg } = await mermaid.render(`mermaid-diagram-${this.count}`, source);
        return { svg, width: Number(MermaidRenderer.VIEW_BOX.exec(svg)?.[1] ?? 0) };
    }

    /**
     * The preview's rule for links holds inside a diagram too. Only an external one stays a real link,
     * opened in a new tab. A link to a document or a heading loses its `href`, so that no click of any
     * button can navigate the app, and is named for the preview to follow. Any other is plain text.
     * The strict level also lets a label bring an image map and a form: an image-map region is a link
     * like any other, and a form is taken apart, because submitting it would leave the app.
     */
    public guardLinks(svg: string, kind: (href: string) => PreviewLink['kind']): string {
        const template = document.createElement('template');
        template.innerHTML = svg;
        for (const form of template.content.querySelectorAll('form')) {
            form.replaceWith(...form.childNodes);
        }
        for (const link of template.content.querySelectorAll('a, AREA')) {
            const href = link.getAttribute('xlink:href') ?? link.getAttribute('href');
            if (href === null) continue;
            const does = kind(href);
            if (does === 'external') {
                link.setAttribute('target', '_blank');
                link.setAttribute('rel', 'noopener noreferrer');
                continue;
            }
            link.removeAttribute('xlink:href');
            link.removeAttribute('href');
            if (does !== 'text') {
                link.setAttribute('data-preview-href', href);
                link.setAttribute('role', 'link');
                link.setAttribute('tabindex', '0');
            }
        }
        return template.innerHTML;
    }

    private load(): Promise<Mermaid> {
        this.library ??= import('mermaid').then(module => module.default).catch((error: unknown) => {
            this.library = undefined;
            throw error;
        });
        return this.library;
    }
}
