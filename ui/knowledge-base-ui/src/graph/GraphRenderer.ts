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
    /** Draws in the colours of the dark theme, or of the light one. */
    setDark(dark: boolean): void;
    /** Replaces what is drawn and lays it out again. */
    render(view: GraphView): void;
    /** Marks one node as selected, or none. */
    select(nodeId: string | undefined): void;
    /** Marks the nodes a search found and dims the others; `undefined` ends that. */
    highlight(nodeIds: ReadonlySet<string> | undefined): void;
    /** Brings one node into view, once the layout has settled. */
    focus(request: FocusRequest): void;
    /** Brings everything that is drawn into view. */
    fit(): void;
    /** One step closer to the centre of the view. */
    zoomIn(): void;
    /** One step back from the centre of the view, as far as the renderer's limit. */
    zoomOut(): void;
    destroy(): void;
}
