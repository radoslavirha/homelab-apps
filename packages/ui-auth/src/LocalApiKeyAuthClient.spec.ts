import { afterEach, describe, expect, it, vi } from 'vitest';
import { LocalApiKeyAuthClient } from './LocalApiKeyAuthClient.js';

const STORAGE_KEY = 'test.api-key';

const remembered = (): string | null => window.localStorage.getItem(STORAGE_KEY);

const answer = (status: number, body = '{}'): Response => new Response(body, { status });

const clientOf = (verify: (key: string) => Promise<Response> = () => Promise.resolve(answer(200))) => {
    const spy = vi.fn(verify);
    return { client: new LocalApiKeyAuthClient({ storageKey: STORAGE_KEY, verify: spy }), verify: spy };
};

/** What the browser sends to this tab after another one changed the storage. */
const changeInAnotherTab = (key: string | null): void => {
    if (key === null) {
        window.localStorage.removeItem(STORAGE_KEY);
    } else {
        window.localStorage.setItem(STORAGE_KEY, key);
    }
    window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, newValue: key }));
};

afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
});

describe('LocalApiKeyAuthClient', () => {
    it('remembers an accepted key, without the whitespace around it', async () => {
        const { client, verify } = clientOf();

        await expect(client.signIn('  key-1\n')).resolves.toBe('accepted');

        expect(verify).toHaveBeenCalledExactlyOnceWith('key-1');
        expect(client.getKey()).toBe('key-1');
        expect(remembered()).toBe('key-1');
    });

    it('starts with the remembered key and does not try it again', () => {
        window.localStorage.setItem(STORAGE_KEY, 'key-1');

        const { client, verify } = clientOf();

        expect(client.getKey()).toBe('key-1');
        expect(verify).not.toHaveBeenCalled();
    });

    it.each([
        { name: 'a 401', response: () => answer(401), result: 'rejected' },
        { name: 'a 403', response: () => answer(403), result: 'forbidden' },
        { name: 'a 404', response: () => answer(404), result: 'unreachable' },
        { name: 'a 500', response: () => answer(500), result: 'unreachable' },
        { name: 'a 200 with the page of the UI', response: () => answer(200, '<!doctype html><html></html>'), result: 'unreachable' }
    ])('answers $result to $name and remembers nothing', async ({ response, result }) => {
        const { client } = clientOf(() => Promise.resolve(response()));

        await expect(client.signIn('key-1')).resolves.toBe(result);

        expect(client.getKey()).toBeUndefined();
        expect(remembered()).toBeNull();
    });

    it('answers unreachable when there is no answer', async () => {
        const { client } = clientOf(() => Promise.reject(new TypeError('Failed to fetch')));

        await expect(client.signIn('key-1')).resolves.toBe('unreachable');

        expect(remembered()).toBeNull();
    });

    it.each([
        { name: 'an empty key', key: '   ' },
        { name: 'a key with a line break', key: 'key\n1' },
        { name: 'a key with a character no header can carry', key: 'key-→' }
    ])('rejects $name without sending it', async ({ key }) => {
        const { client, verify } = clientOf();

        await expect(client.signIn(key)).resolves.toBe('rejected');

        expect(verify).not.toHaveBeenCalled();
    });

    it('forgets the key on sign-out', async () => {
        const { client } = clientOf();
        await client.signIn('key-1');

        client.signOut();

        expect(client.getKey()).toBeUndefined();
        expect(client.wasRefused()).toBe(false);
        expect(remembered()).toBeNull();
    });

    it('forgets a key the API refuses later, and says so until the next sign-in', async () => {
        const { client } = clientOf();
        await client.signIn('key-1');

        client.refuse('key-1');

        expect(client.getKey()).toBeUndefined();
        expect(client.wasRefused()).toBe(true);
        expect(remembered()).toBeNull();

        await client.signIn('key-2');
        expect(client.wasRefused()).toBe(false);
    });

    it('keeps the current key when a late answer refuses an older one', async () => {
        const { client } = clientOf();
        await client.signIn('key-2');

        client.refuse('key-1');

        expect(client.getKey()).toBe('key-2');
        expect(remembered()).toBe('key-2');
    });

    it('does not take a late refusal after sign-out for the reason', async () => {
        const { client } = clientOf();
        await client.signIn('key-1');
        client.signOut();

        client.refuse('key-1');

        expect(client.wasRefused()).toBe(false);
    });

    it('follows a sign-in and a sign-out in another tab', () => {
        const { client } = clientOf();
        const listener = vi.fn();
        client.subscribe(listener);

        changeInAnotherTab('key-1');
        expect(client.getKey()).toBe('key-1');

        changeInAnotherTab(null);
        expect(client.getKey()).toBeUndefined();
        expect(listener).toHaveBeenCalledTimes(2);
    });

    it('sees the sign-out in another tab although somebody else has signed in there since', () => {
        window.localStorage.setItem(STORAGE_KEY, 'key-1');
        const { client } = clientOf();
        const seen: (string | undefined)[] = [];
        client.subscribe(() => seen.push(client.getKey()));

        // A tab that was asleep gets both events late, when the storage already holds the second key.
        window.localStorage.setItem(STORAGE_KEY, 'key-2');
        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, oldValue: 'key-1', newValue: null }));
        window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY, oldValue: null, newValue: 'key-2' }));

        expect(seen).toEqual([undefined, 'key-2']);
    });

    it('follows another tab that cleared the whole storage', async () => {
        const { client } = clientOf();
        client.subscribe(vi.fn());
        await client.signIn('key-1');

        window.localStorage.clear();
        window.dispatchEvent(new StorageEvent('storage', { key: null }));

        expect(client.getKey()).toBeUndefined();
    });

    it('ignores other entries of the storage, and everything once nobody listens', () => {
        const { client } = clientOf();
        const listener = vi.fn();
        const unsubscribe = client.subscribe(listener);

        window.dispatchEvent(new StorageEvent('storage', { key: 'something-else' }));
        unsubscribe();
        changeInAnotherTab('key-1');

        expect(listener).not.toHaveBeenCalled();
        expect(client.getKey()).toBeUndefined();
    });

    it('keeps the key for as long as the page lives when the browser refuses storage', async () => {
        const refuse = () => {
            throw new DOMException('denied', 'SecurityError');
        };
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
        vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuse);
        const { client } = clientOf();

        await expect(client.signIn('key-1')).resolves.toBe('accepted');
        expect(client.getKey()).toBe('key-1');

        client.signOut();
        expect(client.getKey()).toBeUndefined();
    });
});
