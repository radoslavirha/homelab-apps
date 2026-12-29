---
"@radoslavirha/tsed-http-provider": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"knowledge-base-mcp": patch
"miot-bridge-api": patch
---

The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.
