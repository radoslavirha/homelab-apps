---
"@radoslavirha/http-provider": minor
---

Add the `api-key` auth strategy, a workaround for upstreams with no IdP: a static key from a value or a file, sent as `Authorization: Bearer <key>` unless `transport` says otherwise.
