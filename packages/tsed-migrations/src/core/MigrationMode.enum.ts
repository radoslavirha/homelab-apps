/** What an app does with migrations at boot. Deployed, the pods verify and a Job applies. */
export enum MigrationMode {
    /** Apply every pending migration, then reconcile. The default: local runs and tests. */
    Apply = 'APPLY',
    /** Apply nothing; refuse to start if the database is behind. Deployed pods. */
    Verify = 'VERIFY'
}
