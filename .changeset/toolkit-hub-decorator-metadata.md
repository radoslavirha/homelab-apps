---
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"miot-bridge-api": patch
"qr-manager-api": patch
"knowledge-base-mcp": patch
"@radoslavirha/tsed-auth": patch
"@radoslavirha/tsed-resilience": patch
---

Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.
