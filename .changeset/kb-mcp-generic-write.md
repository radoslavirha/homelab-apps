---
"knowledge-base-mcp": major
---

Writing tools are generic: `write` creates (no `version`) or rewrites any `.md` path under the knowledge base's content root, at any depth, and `delete` removes one. `write_document`, `delete_document` and `create_note` are removed. `search`, `list` and `read` return the API's `computed` fields (`area`, `repos`, …) beside `metadata`, which is now the frontmatter as written.
