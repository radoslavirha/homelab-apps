/**
 * What the tests of a consumer need: tokens to send, and a verifier that needs none. An entry of its
 * own, so that nothing that signs a token is in the main one.
 */
export { TEST_SECRET, TestTokenMinter } from './test/TestTokenMinter.js';
export { FakeTokenVerifier, TEST_METHOD } from './test/FakeTokenVerifier.js';

export type { MintTestTokenOptions } from './test/TestTokenMinter.js';
