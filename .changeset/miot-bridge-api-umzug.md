---
"miot-bridge-api": patch
---

Add `umzug` to dependencies so the production image can load the MongoDB migrator from `@radoslavirha/tsed-migrations` (0.31.0 crash-looped with `ERR_MODULE_NOT_FOUND: Cannot find package 'umzug'`).
