---
"qr-manager-api": minor
---

Pods in `VERIFY` check the indexes the models declare and refuse to boot when one is missing; the `migrate up` command applies them through the same reconciler.
