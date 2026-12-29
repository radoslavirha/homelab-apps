---
"@radoslavirha/tsed-migrations": minor
"knowledge-base-api": patch
"miot-bridge-api": patch
"qr-manager-api": patch
---

Each migration engine has its own `events`, so `createMigrator()` takes no argument, and a missing migrations folder is a warning at boot in every app. `MigrationApplier` runs and logs migrations and reconcilers for the boot step and the command, and `PostgresSession` opens the database session of both. A run whose database goes away fails with the error of the migration and exit code 1.
