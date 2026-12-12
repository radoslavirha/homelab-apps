---
"knowledge-base-ui": minor
---

Add the API proxy for deployments with no IdP, a workaround: with `API_UPSTREAM` and `API_KEY_FILE` set, nginx proxies `<base path>/api/` to knowledge-base-api, `GET` only, and adds the key of one tech user. Anyone who can open the UI reads as that user. Without them the image behaves as before.
