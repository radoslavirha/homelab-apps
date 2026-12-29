---
"@radoslavirha/http-provider": minor
"@radoslavirha/tsed-http-provider": minor
"knowledge-base-mcp": patch
---

A list in `params` repeats its key (`id=a&id=b`) and is no longer sent as `id[]=a`, which Ts.ED APIs do not read. `delete` takes a `body` in its options, and `@radoslavirha/tsed-http-provider` exports `AuthStrategy`.
