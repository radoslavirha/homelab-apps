---
"@radoslavirha/health": minor
"@radoslavirha/tsed-health": minor
"@radoslavirha/http-provider": minor
"@radoslavirha/tsed-http-provider": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"knowledge-base-mcp": patch
---

`degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.
