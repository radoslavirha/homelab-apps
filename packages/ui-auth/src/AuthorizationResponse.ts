/**
 * The answer of the identity provider, as it stands in the address of the page the browser comes
 * back to.
 */
export class AuthorizationResponse {
    private static readonly PARAMETERS = [
        'code',
        'state',
        'error',
        'error_description',
        'error_uri',
        'session_state',
        'iss'
    ];

    /**
     * Whether this page load is the way back from the identity provider.
     *
     * `state` is part of every answer, because every request sends one. A page of the app may have
     * a `code` or an `error` of its own in its address, and that is not an answer.
     */
    public static isInAddress(): boolean {
        const params = new URLSearchParams(window.location.search);

        return params.has('state') && (params.has('code') || params.has('error'));
    }

    public static removeFromAddress(): void {
        const { pathname, search, hash } = window.location;
        const params = new URLSearchParams(search);
        for (const parameter of AuthorizationResponse.PARAMETERS) {
            params.delete(parameter);
        }
        const rest = params.toString();
        window.history.replaceState(window.history.state, '', `${pathname}${rest ? `?${rest}` : ''}${hash}`);
    }
}
