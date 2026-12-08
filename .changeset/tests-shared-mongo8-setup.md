---
"qr-manager-api": patch
"miot-bridge-api": patch
"@radoslavirha/tsed-health": patch
"@radoslavirha/tsed-migrations": patch
---

Tests run against MongoDB 8.2 (the production major) through the shared `@radoslavirha/config-vitest/mongo-setup` global setup instead of `@tsed/testcontainers-mongo`'s `mongo:6.0.1`.
