---
"@radoslavirha/auth": minor
"@radoslavirha/tsed-auth": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"miot-bridge-api": patch
"qr-manager-api": patch
---

A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.
