---
"@radoslavirha/tsed-migrations": patch
---

Docs: the migration command does not call the boot step's `apply()`; it runs the engine through a service it shares with the boot step.
