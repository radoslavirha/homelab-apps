---
"@radoslavirha/health": minor
"@radoslavirha/tsed-health": patch
---

`HealthRegistry.evaluate()` also returns the report, so that `HealthCheckService` no longer parses its configuration and builds the report again on every probe.
