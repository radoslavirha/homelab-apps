/**
 * Where a verifier looks for its credential, without knowing what carried it.
 *
 * The narrowest thing a verifier needs, so that `packages/auth` never sees an
 * HTTP request. The Ts.ED guard adapts `ctx.request`; an MQTT hook adapts a
 * CONNECT packet; a test passes an object literal. Widen this only when a real
 * verifier cannot be written without more — every field added here is a field
 * every future transport has to be able to answer.
 *
 * Header lookup is **case-insensitive**, because HTTP header names are and a
 * verifier asking for `authorization` must not depend on how the transport
 * happened to spell it.
 */
export interface CredentialSource {
    header(name: string): string | undefined;
}
