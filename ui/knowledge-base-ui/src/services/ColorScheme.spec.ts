import { afterEach, describe, expect, it, vi } from 'vitest';
import { ColorScheme } from './ColorScheme.js';

const scheme = new ColorScheme();

describe('ColorScheme', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is light only when the system asks for light', () => {
        const matchMedia = vi.fn().mockReturnValueOnce({ matches: true }).mockReturnValueOnce({ matches: false });
        vi.stubGlobal('matchMedia', matchMedia);

        expect(scheme.isLight()).toBe(true);
        expect(scheme.isLight()).toBe(false);
        expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: light)');
    });

    it('tells of a change until unsubscribed', () => {
        const query = new EventTarget();
        vi.stubGlobal('matchMedia', () => query);
        const changed = vi.fn();

        const unsubscribe = scheme.subscribe(changed);
        query.dispatchEvent(new Event('change'));
        unsubscribe();
        query.dispatchEvent(new Event('change'));

        expect(changed).toHaveBeenCalledTimes(1);
    });
});
