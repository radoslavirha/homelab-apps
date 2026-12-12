import type { FocusRequest } from '../model/FocusRequest.js';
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
    /** Marks the nodes a search found and dims the others; `undefined` ends that. */
    highlight(nodeIds: ReadonlySet<string> | undefined): void;
    /** Brings one node into view, once the layout has settled. */
    focus(request: FocusRequest): void;
    destroy(): void;
}
