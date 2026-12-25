/**
 * Every name this app puts on a span or a metric, in one place.
 *
 * Span names, tracer scopes and `job.name` values are a query contract: a Tempo query or a
 * Grafana panel breaks silently when one drifts. A `job.name` value is a **metric** attribute,
 * so each one is a permanent Prometheus series on the `job.*` instruments; the list below is the
 * entire set this app can produce.
 */

/** Instrumentation scope for database migrations. */
export const MIGRATIONS_TRACER_NAME = 'migrations';

/** Root span of the `migrate up` command. */
export const SPAN_MIGRATE_UP = 'migrate up';

/** `job.name` of the `migrate up` command. `snake_case`: it is a metric attribute value. */
export const JOB_MIGRATE_UP = 'migrate_up';
