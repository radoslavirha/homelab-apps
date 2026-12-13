---
"knowledge-base-api": minor
---

`GET /documents/graph` takes `include=external`: each URL the documents link to is a node of kind `external`, linked from the documents citing it. `kb` is now optional on a graph node; without the include the response is as before.
