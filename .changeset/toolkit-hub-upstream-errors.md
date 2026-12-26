---
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"miot-bridge-api": patch
"qr-manager-api": patch
"knowledge-base-mcp": patch
---

An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.
