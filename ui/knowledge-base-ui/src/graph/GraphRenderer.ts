import type { GraphView } from '../model/GraphView.js';

/**
 * Draws a `GraphView` into an element. The page knows only this interface, so another graph
 * library is one new class.
 */
export interface GraphRenderer {
    mount(container: HTMLElement): void;
    /** Called with the node's id on a tap on a node, and with `undefined` on a tap on the background. */
    onNodeTap(handler: (nodeId: string | undefined) => void): void;
    /** Replaces what is drawn and lays it out again. */
    render(view: GraphView): void;
    /** Marks one node as selected, or none. */
    select(nodeId: string | undefined): void;
    destroy(): void;
}
