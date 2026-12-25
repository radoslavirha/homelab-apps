/** Asks the graph to bring one node into view. A higher `request` asks again, also for the same node. */
export interface FocusRequest {
    readonly nodeId: string;
    readonly request: number;
}
