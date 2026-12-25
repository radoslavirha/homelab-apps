---
"miot-bridge-api": patch
---

`POST /command` and `POST /command/raw` answer a successful `SET_PROPERTY` with the value that was set, instead of an empty body.
