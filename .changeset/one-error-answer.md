---
"interactive-map-feeder-api": minor
"knowledge-base-api": minor
"miot-bridge-api": minor
"qr-manager-api": minor
"knowledge-base-mcp": minor
---

Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A request without the body a route needs answers 400 and says what is missing, where it failed with 500 before. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.
