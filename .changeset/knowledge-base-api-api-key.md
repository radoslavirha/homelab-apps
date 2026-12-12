---
"knowledge-base-api": minor
---

Accept `auth.IDP.type: local-api-key`, a workaround for deployments with no IdP: a static key per user as a bearer token, each user with their own roles. A write without `On-Behalf-Of` is then for the user the key belongs to.
