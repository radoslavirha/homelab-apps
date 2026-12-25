---
"miot-bridge-api": patch
---

Publish every property change. One seen in a poll tick without a trace never left the service, kept the shutdown waiting until its hard deadline, and stopped the service from subscribing again after a reconnect. The shutdown also finishes when the broker connection is gone.
