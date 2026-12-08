---
"qr-manager-api": patch
"knowledge-base-api": patch
---

The `migrate up` command runs on `MigrationCommandRunner` from `@radoslavirha/tsed-migrations` and logs through a command logger built from `config.logger` alone; knowledge-base-api's command no longer loads the auth provider.
