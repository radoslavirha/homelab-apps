---
"@radoslavirha/resilience": minor
"interactive-map-feeder-api": patch
---

A circuit breaker can open at low call rates with the new `circuitBreaker.minimumCalls` key, so `/health` reports a ČHMÚ outage once the key is set.
