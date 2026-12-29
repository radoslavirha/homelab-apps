/**
 * What the integration tests of an API need, the kit of `@radoslavirha/auth` included.
 *
 * Imports nothing from the main entry: that one registers `AuthenticationService`, which every unit
 * test with a token helper would then have to satisfy.
 */
export { TestAgentAuthenticator } from './testing/TestAgentAuthenticator.js';
export { FakeTokenVerifier, TEST_METHOD, TEST_SECRET, TestTokenMinter } from '@radoslavirha/auth/testing';

export type { AuthenticatableAgent } from './testing/TestAgentAuthenticator.js';
export type { MintTestTokenOptions } from '@radoslavirha/auth/testing';
