import cytoscape from 'cytoscape';
import type { Core, ElementDefinition, StylesheetJson } from 'cytoscape';
import type { GraphNode } from '../model/GraphNode.js';
import type { GraphView } from '../model/GraphView.js';
import type { GraphRenderer } from './GraphRenderer.js';

/** Draws the graph with Cytoscape.js. Node classes: the node's kind, plus `selected`. */
export class CytoscapeRenderer implements GraphRenderer {
    private static readonly STYLE: StylesheetJson = [
        {
            selector: 'node',
            style: {
                'label': 'data(label)',
                'font-size': 10,
                'color': '#c9d1d9',
                'text-valign': 'bottom',
                'text-margin-y': 4,
                'width': 14,
                'height': 14,
                'background-color': '#58a6ff'
            }
        },
        {
            selector: 'node.missing',
            style: {
                'background-color': '#0d1117',
                'border-width': 2,
                'border-style': 'dashed',
                'border-color': '#f85149',
                'color': '#f85149'
            }
        },
        {
            selector: 'node.hidden',
            style: {
                'background-color': '#6e7681',
                'color': '#6e7681',
                'shape': 'round-rectangle'
            }
        },
        {
            selector: 'node.selected',
            style: {
                'border-width': 3,
                'border-style': 'solid',
                'border-color': '#f0b72f'
            }
        },
        {
            selector: 'edge',
            style: {
                'width': 1,
                'line-color': '#30363d',
                'target-arrow-color': '#30363d',
                'target-arrow-shape': 'triangle',
                'curve-style': 'bezier'
            }
        }
    ];

    private cy?: Core;
    private handler: (nodeId: string | undefined) => void = () => undefined;

    public mount(container: HTMLElement): void {
        this.cy = cytoscape({ container, style: CytoscapeRenderer.STYLE, minZoom: 0.1, maxZoom: 4 });
        // A tap on a node bubbles up to the core too; only the background's own tap clears.
        this.cy.on('tap', event => {
            if (event.target === this.cy) this.handler(undefined);
        });
        this.cy.on('tap', 'node', event => this.handler((event.target as cytoscape.NodeSingular).id()));
    }

    public onNodeTap(handler: (nodeId: string | undefined) => void): void {
        this.handler = handler;
    }

    public render(view: GraphView): void {
        const cy = this.cy;
        if (cy === undefined) return;
        cy.batch(() => {
            cy.elements().remove();
            cy.add(this.toElements(view));
        });
        cy.layout({ name: 'cose', animate: false }).run();
    }

    public select(nodeId: string | undefined): void {
        const cy = this.cy;
        if (cy === undefined) return;
        cy.nodes('.selected').removeClass('selected');
        if (nodeId !== undefined) {
            cy.getElementById(nodeId).addClass('selected');
        }
    }

    public destroy(): void {
        this.cy?.destroy();
        this.cy = undefined;
    }

    private toElements(view: GraphView): ElementDefinition[] {
        return [
            ...view.nodes.map(node => ({ group: 'nodes' as const, data: { id: node.id, label: this.label(node) }, classes: node.kind })),
            ...view.edges.map(edge => ({
                group: 'edges' as const,
                data: { id: `${edge.source}->${edge.target}`, source: edge.source, target: edge.target, count: edge.count }
            }))
        ];
    }

    private label(node: GraphNode): string {
        if (node.kind === 'hidden') return `${node.kb} (no access)`;
        if (node.kind === 'missing') return `${node.docId ?? node.id} (missing)`;
        return node.title ?? node.docId ?? node.id;
    }
}
