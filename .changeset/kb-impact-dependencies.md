---
"knowledge-base-api": minor
---

`GET /documents/impact` lists every document that depends on the given ones, directly or through others and across knowledge bases. A knowledge base turns it on by naming the frontmatter keys that hold a document's dependencies (`impact.keys` in `kb.yaml`); they are indexed as links and may be written as `[[folder/doc]]`. A query parameter repeated more than 20 times is no longer misread, which also affected `filter` of `GET /documents/graph`.
