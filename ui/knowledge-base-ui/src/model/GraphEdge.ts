/** The links from one node to another. */
export interface GraphEdge {
    readonly source: string;
    readonly target: string;
    readonly count: number;
}
