---
"knowledge-base-api": minor
---

Writes are generic: a knowledge base with `git.contentRoot` takes `PUT` / `DELETE /documents` on any `.md` path under it, at any depth, with generic frontmatter checks; one without is read-only, and `POST /notes` refuses every note. Computed `area` and `repos` follow the configured roots.
