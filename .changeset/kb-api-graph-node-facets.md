---
"knowledge-base-api": minor
---

Graph nodes no longer carry `type` and `area`; `include=metadata` returns the frontmatter and the new `include=computed` the computed fields, so a caller reads any key from them. `GET /documents/facets` lists the keys and values of both, and `GET /documents/graph` takes a repeatable `filter`.
