---
"@radoslavirha/auth": minor
"@radoslavirha/tsed-auth": minor
---

The helpers for tests have an entry of their own: `TestTokenMinter` and `FakeTokenVerifier` come from `@radoslavirha/auth/testing`, and `@radoslavirha/tsed-auth/testing` has them too, next to `TestAgentAuthenticator`. That entry registers no provider, and the main entries of both packages have nothing that signs a token.
