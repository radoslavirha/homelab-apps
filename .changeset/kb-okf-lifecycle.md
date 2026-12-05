---
"knowledge-base-api": major
---

Search demotes by the OKF v0.3 lifecycle keys (§5.4) in every knowledge base: a document with `status: deprecated`, or with a non-empty `superseded_by` (a path or a list), is moved to the end of the results. The document `superseded_by` names is not demoted. `status: abandoned` and `supersedes` no longer demote anything.
