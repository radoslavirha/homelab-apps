---
"knowledge-base-api": patch
---

Scheduled indexing no longer skips a built knowledge base whose cursor a migration cleared: "never indexed" now means no cursor and no successful run, so the next scheduled run lists it in full instead of waiting for `POST /reindex`.
