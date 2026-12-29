import { TestTokenMinter, type MintTestTokenOptions } from '@radoslavirha/auth/testing';
import { TEST_ROLES } from './fixtures.js';

/** Test tokens, signed with `TestTokenMinter.mint`'s defaults, which config/test.json trusts. */
export class TestTokens {
    /** A token the test endpoint accepts — a reader — unless `options` say otherwise. */
    public static user(options: MintTestTokenOptions = {}): Promise<string> {
        return TestTokenMinter.mint({ ...options, claims: { roles: [TEST_ROLES.READER], ...options.claims } });
    }
}
