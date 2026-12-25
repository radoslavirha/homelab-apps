---
"knowledge-base-api": minor
---

A person can write and delete documents without the `On-Behalf-Of` header: the commit names the `sub` of their token. A service (`subjectKind: "service"` on its trusted issuer) still sends the header. A person who sends another name than their own gets `403`.
