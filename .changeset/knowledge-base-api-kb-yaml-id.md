---
"knowledge-base-api": minor
---

A knowledge base declares its id in `kb.yaml` at its source root; one without a valid id answers 503, and `GET /conventions` returns the id. Add `kb.yaml` to every knowledge base before deploying.
