---
"@radoslavirha/otel": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"knowledge-base-mcp": patch
"miot-bridge-api": patch
"qr-manager-api": patch
---

The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.
