---
"@radoslavirha/ui-auth": minor
---

Add `LocalApiKeyAuthClient` and `LocalApiKeyAuthConfigSchema`: sign-in with an API key the browser remembers, for a UI that adds the variant to its own configuration. `useAuth()` gains `refuseAccessToken(token)`, for an app to report a `401`.
