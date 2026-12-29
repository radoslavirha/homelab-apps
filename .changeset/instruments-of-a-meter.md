---
"@radoslavirha/otel": minor
"@radoslavirha/auth": minor
"knowledge-base-api": patch
"miot-bridge-api": patch
---

`MeterInstruments` creates the instruments of a meter once per meter provider, so that metrics are recorded also when the first use comes before the SDK starts. `@opentelemetry/api` is only a peer of `@radoslavirha/otel` and `@radoslavirha/auth`: the app installs it.
