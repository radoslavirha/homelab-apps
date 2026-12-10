import { createRoot } from 'react-dom/client';
import type { Root } from 'react-dom/client';
import type { GraphNode } from '../model/GraphNode.js';
import type { GraphView } from '../model/GraphView.js';
import type { ForceGraphData } from './ForceGraphData.js';
import { ForceGraphView } from './ForceGraphView.js';
import type { ForceNode } from './ForceNode.js';
import type { GraphRenderer } from './GraphRenderer.js';

/**
 * Draws the graph with react-force-graph-2d, in a React root of its own inside the container.
 * It follows the container's size and the system's light or dark scheme, as the ui-kit does.
 * Nodes keep their position across renders, so a filter change does not scatter the graph.
 */
export class ForceGraphRenderer implements GraphRenderer {
    private static readonly LIGHT_QUERY = '(prefers-color-scheme: light)';

    private root?: Root;
    private observer?: ResizeObserver;
    private media?: MediaQueryList;
    private data: ForceGraphData = { nodes: [], links: [] };
    private selectedId?: string;
    private width?: number;
    private height?: number;
    private dark = true;
    private handler: (nodeId: string | undefined) => void = () => undefined;

    private readonly onScheme = (event: MediaQueryListEvent): void => {
        this.dark = !event.matches;
        this.draw();
    };

    public mount(container: HTMLElement): void {
        this.root = createRoot(container);
        this.resize(container.clientWidth, container.clientHeight);
        if (typeof ResizeObserver !== 'undefined') {
            this.observer = new ResizeObserver(([entry]) => {
                this.resize(entry.contentRect.width, entry.contentRect.height);
                this.draw();
            });
            this.observer.observe(container);
        }
        if (typeof window.matchMedia === 'function') {
            this.media = window.matchMedia(ForceGraphRenderer.LIGHT_QUERY);
            this.dark = !this.media.matches;
            this.media.addEventListener('change', this.onScheme);
        }
        this.draw();
    }

    public onNodeTap(handler: (nodeId: string | undefined) => void): void {
        this.handler = handler;
    }

    public render(view: GraphView): void {
        if (this.root === undefined) return;
        this.data = this.toData(view);
        this.draw();
    }

    public select(nodeId: string | undefined): void {
        if (this.root === undefined) return;
        this.selectedId = nodeId;
        this.draw();
    }

    public destroy(): void {
        this.observer?.disconnect();
        this.observer = undefined;
        this.media?.removeEventListener('change', this.onScheme);
        this.media = undefined;
        const root = this.root;
        this.root = undefined;
        // Called from a React effect cleanup: unmounting a root while React commits is refused.
        if (root !== undefined) queueMicrotask(() => root.unmount());
    }

    private draw(): void {
        this.root?.render(
            <ForceGraphView
                data={this.data}
                selectedId={this.selectedId}
                dark={this.dark}
                width={this.width}
                height={this.height}
                onTap={nodeId => this.handler(nodeId)}
            />
        );
    }

    private resize(width: number, height: number): void {
        this.width = width > 0 ? Math.floor(width) : undefined;
        this.height = height > 0 ? Math.floor(height) : undefined;
    }

    private toData(view: GraphView): ForceGraphData {
        const previous = new Map(this.data.nodes.map(node => [node.id, node]));
        const degree = new Map<string, number>();
        for (const edge of view.edges) {
            degree.set(edge.source, (degree.get(edge.source) ?? 0) + 1);
            degree.set(edge.target, (degree.get(edge.target) ?? 0) + 1);
        }
        const nodes = view.nodes.map((node): ForceNode => {
            const before = previous.get(node.id);
            return {
                id: node.id,
                node,
                label: this.label(node),
                folder: this.folder(node),
                degree: degree.get(node.id) ?? 0,
                x: before?.x,
                y: before?.y,
                vx: before?.vx,
                vy: before?.vy
            };
        });
        const links = view.edges.map(edge => ({ source: edge.source, target: edge.target, count: edge.count }));
        return { nodes, links };
    }

    private label(node: GraphNode): string {
        if (node.kind === 'hidden') return `${node.kb} (no access)`;
        if (node.kind === 'missing') return `${node.docId ?? node.id} (missing)`;
        return node.title ?? node.docId ?? node.id;
    }

    /** The knowledge base plus the document's top folder; the knowledge base alone for a top-level document. */
    private folder(node: GraphNode): string | undefined {
        if (node.kind === 'hidden') return undefined;
        const docId = node.docId ?? '';
        const slash = docId.indexOf('/');
        return slash > 0 ? `${node.kb}/${docId.slice(0, slash)}` : node.kb;
    }
}
