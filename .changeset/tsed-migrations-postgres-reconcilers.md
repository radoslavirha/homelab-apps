---
"@radoslavirha/tsed-migrations": minor
---

Add the `/postgres` engine (`PostgresMigrator` on node-pg-migrate) and the `Reconciler` contract: the boot step's `createReconcilers()` replaces `reconcile()`, `APPLY` applies every reconciler and `VERIFY` checks them, failing boot with `ReconcileDriftError` on drift. `MongoIndexReconciler` takes its models in the constructor and gains `check()`; `ensureDeclaredIndexes()` is removed.
