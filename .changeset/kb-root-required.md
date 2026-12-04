---
"knowledge-base-api": major
---

`git.contentRoot` is required on every knowledge base and `git.include` is gone: a knowledge base is indexed from its content root and optional mirror root only, minus `exclude`, and a config without a content root fails at boot. `POST /notes` is removed; write notes with `PUT /documents` under the content root. Computed `area` and `repos` come only from the roots.
