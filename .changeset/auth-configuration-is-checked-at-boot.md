---
"@radoslavirha/auth": minor
"interactive-map-feeder-api": patch
"knowledge-base-api": patch
"knowledge-base-mcp": patch
"miot-bridge-api": patch
"qr-manager-api": patch
---

The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.
