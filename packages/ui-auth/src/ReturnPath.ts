/** Where the user was when a redirect to the identity provider began. */
export class ReturnPath {
    /**
     * The page that is open now, as an absolute path.
     *
     * The query string and the part after `#` belong to it: the user does not see the redirect, so
     * a filtered list or a chapter must be there again after it. The path waits in the browser's
     * storage and is not sent to the identity provider.
     */
    public static ofThisPage(): string {
        return `${window.location.pathname}${window.location.search}${window.location.hash}`;
    }

    /**
     * The path that was stored with the request, or `undefined` when there is none to go to.
     *
     * The callback route is none: it would lead back to itself.
     *
     * @param state what the app stored with the request
     * @param redirectUri the registered redirect URI, which names the callback route
     */
    public static fromState(state: unknown, redirectUri: string): string | undefined {
        const returnTo = (state as { returnTo?: unknown } | null | undefined)?.returnTo;
        if (typeof returnTo !== 'string' || !returnTo.startsWith('/')) {
            return undefined;
        }

        const url = ReturnPath.onThisSite(returnTo);
        if (!url || ReturnPath.pageOf(url) === ReturnPath.pageOf(new URL(redirectUri))) {
            return undefined;
        }

        return ReturnPath.pathOf(url);
    }

    /**
     * The path without the base path, as a router expects it that adds its base path itself.
     *
     * `undefined` when what is left is not a page of this site.
     */
    public static toRoute(returnTo: string, basePath: string): string | undefined {
        const base = basePath.replace(/\/$/, '');
        const rest = returnTo.startsWith(base) ? returnTo.slice(base.length) : returnTo;
        // `/app` is no base path of `/app-two/x`: the name has to end where the base path ends.
        const route = rest === '' || /^[/?#]/.test(rest) ? rest : returnTo;
        const url = ReturnPath.onThisSite(route.startsWith('/') ? route : `/${route}`);

        return url && ReturnPath.pathOf(url);
    }

    private static onThisSite(path: string): URL | undefined {
        const { origin } = window.location;
        const url = URL.canParse(path, origin) ? new URL(path, origin) : undefined;

        return url?.origin === origin && !url.pathname.startsWith('//') ? url : undefined;
    }

    private static pathOf({ pathname, search, hash }: URL): string {
        return `${pathname}${search}${hash}`;
    }

    private static pageOf({ pathname }: URL): string {
        return pathname.replace(/\/+$/, '');
    }
}
