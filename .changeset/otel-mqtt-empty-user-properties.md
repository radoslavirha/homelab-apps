---
"@radoslavirha/otel": patch
---

`withMqttPublishSpan` hands the callback `undefined` instead of an empty map when there is no trace to propagate, because MQTT.js never sends a packet with empty user properties.
