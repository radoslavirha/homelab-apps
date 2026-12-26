---
"miot-bridge-api": minor
---

`POST /command` and `POST /command/raw` answer 400 to a request without a body, where they failed with 500, and OpenAPI marks the body as required.
