---
"knowledge-base-mcp": major
---

`list` returns `id` and `title` only; `metadata: true` adds `version`, `url`, `metadata` and `computed`, which were always there before. An endpoint can keep places in a search for chosen documents (`mcpServers[].search.reserved`): a search without a `filter` then also returns them as `reserved`, beside `hits`.
