/**
 * What came of a sign-in:
 *  - accepted    the key works and is remembered
 *  - rejected    the API does not know the key
 *  - forbidden   the API knows the key and lets it do nothing here
 *  - unreachable no usable answer, so nothing is known about the key
 */
export type LocalApiKeySignInResult = 'accepted' | 'rejected' | 'forbidden' | 'unreachable';

export interface LocalApiKeyAuthClientOptions {
    /** The `localStorage` entry of the key. Every app has its own: they can share an origin. */
    readonly storageKey: string;
    /** Sends a request that needs a sign-in, with this key as the bearer token, and returns the answer as it is. */
    readonly verify: (key: string) => Promise<Response>;
}

/**
 * Sign-in with an API key the user types, remembered in `localStorage` until they log out or the
 * API refuses it. There is no session to recover a key from, so memory alone, as for the OIDC
 * tokens, would ask again on every reload.
 *
 * Storage may be missing or refuse access (private mode, a blocked origin). The key then lives as
 * long as the page.
 */
export class LocalApiKeyAuthClient {
    public readonly type = 'local-api-key';

    private readonly options: LocalApiKeyAuthClientOptions;
    private readonly listeners = new Set<() => void>();
    private key: string | undefined;
    private refused = false;

    public constructor(options: LocalApiKeyAuthClientOptions) {
        this.options = options;
        this.key = this.read();
    }

    /** The key of the signed-in user. */
    public getKey(): string | undefined {
        return this.key;
    }

    /** True when the user is signed out because the API stopped accepting the key. */
    public wasRefused(): boolean {
        return this.refused;
    }

    /** Tries the key and remembers it only when the API accepts it. */
    public async signIn(input: string): Promise<LocalApiKeySignInResult> {
        const key = input.trim();
        if (!this.isSendable(key)) {
            return 'rejected';
        }

        let response: Response;
        try {
            response = await this.options.verify(key);
        } catch {
            return 'unreachable';
        }
        if (response.status === 401) {
            return 'rejected';
        }
        if (response.status === 403) {
            return 'forbidden';
        }
        if (!response.ok || !(await this.isJson(response))) {
            return 'unreachable';
        }

        this.write(key);
        this.change(key, false);
        return 'accepted';
    }

    public signOut(): void {
        this.write(undefined);
        this.change(undefined, false);
    }

    /**
     * The API answered `401` to a request with this key. An answer to an older key is ignored: the
     * user may have signed in again while it was on its way.
     */
    public refuse(key: string): void {
        if (key !== this.key) {
            return;
        }
        this.write(undefined);
        this.change(undefined, true);
    }

    /** Calls `listener` whenever the key changes, in this tab or in another one. Returns the unsubscribe function. */
    public subscribe(listener: () => void): () => void {
        if (this.listeners.size === 0) {
            window.addEventListener('storage', this.onStorage);
        }
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
            if (this.listeners.size === 0) {
                window.removeEventListener('storage', this.onStorage);
            }
        };
    }

    /**
     * Sent by the browser for a change in another tab. `key` is null when that tab cleared the whole storage.
     *
     * The value comes from the event, not from the storage: a tab that was asleep gets a sign-out and
     * the next sign-in late, and has to see the first one to drop what it loaded for the last user.
     */
    private readonly onStorage = (event: StorageEvent): void => {
        if (event.key === null || event.key === this.options.storageKey) {
            this.change(event.newValue ?? undefined, false);
        }
    };

    private change(key: string | undefined, refused: boolean): void {
        this.key = key;
        this.refused = refused;
        for (const listener of this.listeners) {
            listener();
        }
    }

    /** `Headers` throws on a value no header can carry, and its message can hold the value. */
    private isSendable(key: string): boolean {
        if (key.length === 0) {
            return false;
        }
        try {
            new Headers().set('Authorization', `Bearer ${key}`);
            return true;
        } catch {
            return false;
        }
    }

    /** A server without a route to the API answers a UI's request with `200` and its index.html, whatever the key. */
    private async isJson(response: Response): Promise<boolean> {
        try {
            await response.json();
            return true;
        } catch {
            return false;
        }
    }

    private read(): string | undefined {
        try {
            return window.localStorage.getItem(this.options.storageKey) ?? undefined;
        } catch {
            return undefined;
        }
    }

    private write(key: string | undefined): void {
        try {
            if (key === undefined) {
                window.localStorage.removeItem(this.options.storageKey);
            } else {
                window.localStorage.setItem(this.options.storageKey, key);
            }
        } catch {
            // Storage refused: the key lives as long as the page.
        }
    }
}
