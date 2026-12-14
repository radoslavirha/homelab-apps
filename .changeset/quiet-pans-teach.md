---
"knowledge-base-api": minor
---

A knowledge base can keep skills in one folder, named by `skillsPath` in `kb.yaml` (or `knowledgeBases[]`): `GET /skills` lists them and `GET /skills/file` returns one of their files. Nothing under that folder is indexed or written through the API.
