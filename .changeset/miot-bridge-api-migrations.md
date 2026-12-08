---
"miot-bridge-api": minor
---

Add database migrations: a `migrate up` command (`dist/cli.js`) and a boot step that applies pending MongoDB migrations (`migrations.mode`: `APPLY` default, `VERIFY`). No migrations yet.
