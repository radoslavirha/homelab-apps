---
"miot-bridge-api": minor
---

Write routes now require the role `miot-bridge.admin`, like `/command`: `POST` and `DELETE` on `/devices`, `/devices/:deviceId/notifications` and `/model-property-overrides`, and `POST /devices/discover`. Callers without the role get `403`. `GET` routes are unchanged.
