import type { CredentialSource } from './CredentialSource.js';

/**
 * A `CredentialSource` over a plain record of headers.
 *
 * For transports that already hold headers as an object, and for tests. Keys are
 * lowercased on the way in so lookup is case-insensitive whatever the caller did.
 */
export class HeaderCredentialSource implements CredentialSource {
    private readonly headers: ReadonlyMap<string, string | undefined>;

    public constructor(headers: Readonly<Record<string, string | undefined>>) {
        this.headers = new Map(Object.entries(headers).map(([key, value]) => [key.toLowerCase(), value]));
    }

    public header(name: string): string | undefined {
        return this.headers.get(name.toLowerCase());
    }
}
