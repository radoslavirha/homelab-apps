/** The colours one theme draws the graph with. Hex `#rrggbb`, so an alpha can be appended. */
export interface GraphPalette {
    readonly dark: boolean;
    readonly background: string;
    readonly foreground: string;
    /** Links, hidden nodes. */
    readonly muted: string;
    /** The selected node. */
    readonly selected: string;
    /** Missing nodes. */
    readonly missing: string;
    /** One is picked per folder. */
    readonly folders: readonly string[];
}
