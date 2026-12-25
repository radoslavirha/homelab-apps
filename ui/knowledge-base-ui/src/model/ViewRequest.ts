/** Asks the graph to move its view. A higher `request` asks again, also for the same action. */
export interface ViewRequest {
    readonly action: 'fit' | 'in' | 'out';
    readonly request: number;
}
