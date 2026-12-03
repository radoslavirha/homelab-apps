---
"knowledge-base-api": minor
---

Authorization per knowledge base: `knowledgeBases[].roles` maps `READER` / `EDITOR` / `ADMIN` to IdP roles, and each route checks its level in every knowledge base it touches instead of the API-wide role floors. **Breaking config change:** `readers` is removed and every level must be mapped; the API no longer names any role itself. A caller holding no level in a named knowledge base now gets `404` (was `403`).
