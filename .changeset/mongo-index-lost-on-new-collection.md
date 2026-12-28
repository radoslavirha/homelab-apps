---
"@radoslavirha/tsed-migrations": patch
"qr-manager-api": patch
---

`MongoIndexReconciler` waits until mongoose has created the collection before it creates the indexes. On a new database MongoDB could answer "ok" and leave a declared index out.
