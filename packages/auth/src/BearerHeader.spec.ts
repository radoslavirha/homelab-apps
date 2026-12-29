import { describe, expect, it } from 'vitest';
import { BearerHeader } from './BearerHeader.js';

describe('BearerHeader.challenge', () => {
    it('names the scheme alone to a caller who sent nothing', () => {
        expect(BearerHeader.challenge(false)).toBe('Bearer');
    });

    it('says that the token is invalid to a caller who sent one', () => {
        expect(BearerHeader.challenge(true)).toBe('Bearer error="invalid_token"');
    });
});
