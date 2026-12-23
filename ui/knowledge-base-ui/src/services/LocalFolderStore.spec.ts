import { afterEach, describe, expect, it } from 'vitest';
import { LocalFolderStore } from './LocalFolderStore.js';

const KEY = 'knowledge-base-ui.local-folders';

const refusing = (): Storage => {
    throw new Error('SecurityError');
};

afterEach(() => {
    window.localStorage.clear();
});

describe('LocalFolderStore', () => {
    it('keeps a folder per knowledge base in localStorage', () => {
        const store = new LocalFolderStore();
        store.set('development', ' /home/jdoe/kb ');
        store.set('homelab', '/home/jdoe/homelab');

        expect(store.get('development')).toBe('/home/jdoe/kb');
        expect(new LocalFolderStore().get('homelab')).toBe('/home/jdoe/homelab');
        expect(JSON.parse(window.localStorage.getItem(KEY) ?? '')).toEqual({ development: '/home/jdoe/kb', homelab: '/home/jdoe/homelab' });
    });

    it('forgets a folder set to blank or unset', () => {
        const store = new LocalFolderStore();
        store.set('development', '/kb');
        store.set('homelab', '/homelab');
        store.set('development', '  ');
        store.set('homelab', undefined);

        expect(store.get('development')).toBeUndefined();
        expect(store.get('homelab')).toBeUndefined();
    });

    it('finds nothing in malformed storage', () => {
        const store = new LocalFolderStore();
        window.localStorage.setItem(KEY, 'not json');
        expect(store.get('development')).toBeUndefined();
        window.localStorage.setItem(KEY, '["/kb"]');
        expect(store.get('0')).toBeUndefined();
        window.localStorage.setItem(KEY, '{"development": 1, "homelab": "/homelab"}');
        expect(store.get('development')).toBeUndefined();
        expect(store.get('homelab')).toBe('/homelab');
    });

    it('finds nothing and drops writes when storage refuses access', () => {
        const store = new LocalFolderStore(refusing);
        expect(() => store.set('development', '/kb')).not.toThrow();
        expect(store.get('development')).toBeUndefined();
    });
});
