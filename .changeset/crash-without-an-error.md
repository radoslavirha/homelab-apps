---
"@radoslavirha/tsed-health": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"knowledge-base-mcp": patch
"miot-bridge-api": patch
"qr-manager-api": patch
---

A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.
