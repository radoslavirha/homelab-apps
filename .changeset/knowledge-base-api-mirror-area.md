---
"knowledge-base-api": minor
---

A mirrored document's computed `area` is now the first folder under the mirror root (the repository it came from) instead of the mirror root's own name. Run `POST /reindex?full=true` once to update documents already indexed.
