export interface MongoLeaseOptions {
    /** How long a lease lives without a heartbeat. Default 60 s. */
    readonly leaseMs: number;
    /** How often the holder extends its lease. Must be well under `leaseMs`. Default 15 s. */
    readonly heartbeatMs: number;
    /** How often a waiting runner tries again. Default 1 s. */
    readonly pollMs: number;
    /** How long to wait for a held lease before giving up. Default 5 min (the Job's deadline is 10). */
    readonly waitTimeoutMs: number;
}
