---
"qr-manager-api": minor
---

`GET /qr-codes/:id/image` accepts a PNG `size` of up to 1024 px, down from 4096, to keep memory use of parallel renders low. A larger size gets `400`. The UI already downloads at 1024 px; use `format=svg` for larger prints.
