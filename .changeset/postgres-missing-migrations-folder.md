---
"@radoslavirha/tsed-migrations": patch
---

`PostgresMigrator.up()` applies nothing when the migrations folder does not exist, as `pending()` and `verify()` already did, instead of failing with `ENOENT`.
