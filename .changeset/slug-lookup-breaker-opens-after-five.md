---
"qr-manager-api": patch
---

The circuit breaker around the slug lookup opens after 5 failed lookups. Before, it needed 50 in 10 seconds and hardly ever opened.
