---
"interactive-map-feeder-api": minor
"knowledge-base-api": minor
"miot-bridge-api": minor
"qr-manager-api": minor
"knowledge-base-mcp": minor
"@radoslavirha/auth": patch
"@radoslavirha/http-provider": patch
"@radoslavirha/miot-device": patch
"@radoslavirha/otel": patch
"@radoslavirha/tsed-auth": patch
"@radoslavirha/tsed-http-provider": patch
"@radoslavirha/tsed-migrations": patch
---

Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.
