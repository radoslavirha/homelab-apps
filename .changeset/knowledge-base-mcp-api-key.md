---
"knowledge-base-mcp": minor
---

Add the `local-api-key` endpoint auth type, a workaround for deployments with no IdP: a static key per user as a bearer token, each user with their own roles. knowledge-base-api can be called with a key too (`externalApis.KNOWLEDGE_BASE_API.auth.strategy: api-key`).
