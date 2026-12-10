/**
 * The client of an app configured with `{ "type": "unauthenticated" }`. It has
 * nothing to call: there is no IdP, no login and no token.
 */
export class UnauthenticatedAuthClient {
    public readonly type = 'unauthenticated';
}
