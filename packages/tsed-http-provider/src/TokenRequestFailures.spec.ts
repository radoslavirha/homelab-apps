import axios from 'axios';
import { describe, expect, it } from 'vitest';
import { TokenRequestFailures } from './TokenRequestFailures.js';

describe('TokenRequestFailures', () => {
    it('knows an error of the client it is attached to, and passes it on unchanged', async () => {
        expect.assertions(2);
        const refused = new Error('refused');
        const instance = axios.create({ adapter: () => Promise.reject(refused) });
        TokenRequestFailures.attach(instance);

        await expect(instance.get('/token')).rejects.toBe(refused);
        expect(TokenRequestFailures.has(refused)).toBe(true);
    });

    it('does not know an error of another client', async () => {
        expect.assertions(2);
        const refused = new Error('refused');
        const instance = axios.create({ adapter: () => Promise.reject(refused) });

        await expect(instance.get('/data')).rejects.toBe(refused);
        expect(TokenRequestFailures.has(refused)).toBe(false);
    });

    it('answers false for what is no error', () => {
        expect(TokenRequestFailures.has(undefined)).toBe(false);
        expect(TokenRequestFailures.has('refused')).toBe(false);
    });
});
