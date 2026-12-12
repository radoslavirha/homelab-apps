---
"@radoslavirha/auth": minor
---

Add the `local-api-key` verifier type, a workaround for deployments with no IdP: `Authorization: Bearer <key>` matched against configured users, each with a key from a file or a value and its own roles.
