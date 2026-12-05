---
"knowledge-base-api": minor
---

Frontmatter is validated by the knowledge base's own JSON Schemas (`.ok/config.yml`, as OpenKnowledge applies them): `PUT /documents` refuses a finding with `400` and one `RULES_FINDING` entry each, an index run logs and counts findings (`knowledge_base.rules.findings`) and still indexes the document. Schemas are compiled with ajv in strict mode; a glob that does not compile and a schema ajv refuses are reported in `GET /status`.
