import { VerifierType } from '@radoslavirha/auth';

/**
 * How one MCP endpoint admits its callers: the `type` of `mcpServers[].auth`.
 *
 * Values are lowercase, against the repository's enum rule, because they are config values
 * shared with `@radoslavirha/auth`'s `VerifierType` (`unauthenticated` is the same word in the
 * API's `auth` block and here).
 */
export enum McpAuthType {
    /** An OAuth resource server with Authentik as the authorization server. The default when `type` is absent. */
    OAuth = 'oauth',
    /** No sign-in: every request is one configured principal with every configured role. Trusted networks only. */
    Unauthenticated = VerifierType.Unauthenticated,
    /** A static key per user, sent as a bearer token. A workaround for a deployment with no IdP. */
    LocalApiKey = VerifierType.LocalApiKey
}
