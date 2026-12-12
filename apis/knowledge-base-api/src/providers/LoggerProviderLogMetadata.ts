import type { PrincipalKind } from '@radoslavirha/auth';

/**
 * Fields `LoggerProvider` adds to every line written while a request is handled — the
 * `Request completed` / `Request failed` line included. Absent outside a request and before the
 * guard has verified a caller (a `401`).
 *
 * Who called, never with what: no token, no claim beyond these three.
 *
 * The index signature keeps per-call metadata open (`{ event, … }` on the root logger): an
 * interface of optional fields alone is a weak type, and TypeScript would reject every other key.
 */
export interface LoggerProviderLogMetadata {
    [key: string]: unknown;
    /**
     * The verified caller's `sub`, e.g. `ak-development-kb-mcp-client_credentials` for a service account.
     * Under an `unauthenticated` auth entry, its `defaultSubject` or the unverified `subjectHeader` label;
     * under a `local-api-key` one, the name of the user whose key was sent.
     */
    principalSubject?: string;
    /** `human`, `service` or `device` — the `subjectKind` of the trusted issuer, `unauthenticated` entry or `local-api-key` user. */
    principalKind?: PrincipalKind;
    /**
     * The `iss` that vouched for the caller: one Authentik provider per client, so it names the client.
     * `unauthenticated` when nobody did — an `unauthenticated` auth entry admitted the request.
     * `local-api-key` under a `local-api-key` entry.
     */
    principalIssuer?: string;
}
