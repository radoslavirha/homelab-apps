---
"knowledge-base-api": major
---

A `409` of `PUT` and `DELETE /documents` carries the document as the source holds it now in `data.current` (`content`, `version`), described in OpenAPI, instead of an entry named `CURRENT` in `errors`. `data.current` is `null` when a create is refused although the document does not exist.
