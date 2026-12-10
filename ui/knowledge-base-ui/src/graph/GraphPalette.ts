/** The colours one theme draws the graph with. Hex `#rrggbb`, so an alpha can be appended. */
export interface GraphPalette {
    readonly dark: boolean;
    readonly background: string;
    readonly foreground: string;
    /** Links, hidden nodes. */
    readonly muted: string;
    /** The selected node, and the hovered node with its neighbours and links. No tint comes close to it. */
    readonly highlight: string;
    /** Missing nodes. */
    readonly missing: string;
    /** One muted tint per knowledge base, repeating after the last. */
    readonly tints: readonly string[];
}
