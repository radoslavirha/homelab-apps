---
"knowledge-base-api": minor
---

The token formats of providers that a write is refused for come from `@secretlint/core` instead of a list of our own, so many more are known. The refusal names the rule, such as `a known secret format (github)`. No longer refused: dummy values that are no real token, and `sk-` followed by hex digits only.
