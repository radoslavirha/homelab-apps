---
"knowledge-base-api": minor
---

Add the `migrate up` command entry point (`dist/cli.js`): applies pending migrations, then each model's HNSW index and each knowledge base's row, for a migration Job.
