---
"@radoslavirha/tsed-migrations": minor
---

A missing migrations folder reads as holding no migrations and emits `MigrationEventType.FolderMissing`, instead of failing with `ENOENT`. `MigrationsBootStep` passes its events to `createMigrator(events)` and logs that event as a warning.
