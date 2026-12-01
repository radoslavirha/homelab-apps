---
"knowledge-base-api": minor
---

`knowledgeBases[].git.exclude`: path prefixes never indexed, even under `include` (default `[]`), so a repository indexed from its root (`include: ['']`) can skip tool folders such as `.github/` or `.claude/`. New `GET /documents/list`: every document of the readable knowledge bases without content, by metadata `filter` and path `prefix`, ordered by knowledge base and path, cursor-paginated — plain SQL, no embedding.
