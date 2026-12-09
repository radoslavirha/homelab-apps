---
"knowledge-base-api": patch
---

A document skipped for a NUL byte no longer makes every indexing run relist the whole knowledge base: its stored row gets the current links version.
