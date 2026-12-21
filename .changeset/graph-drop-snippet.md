---
"knowledge-base-api": minor
"knowledge-base-ui": patch
---

The link graph drops `include=snippet`: nothing asked for it, and it read the frontmatter `description` key. An unknown `include` is `400`.
