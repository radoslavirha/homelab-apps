---
"knowledge-base-api": minor
---

The token formats of providers that a write is refused for come from `@secretlint/core` instead of a list of our own, so many more are known. The refusal names the rule, such as `a known secret format (github)`. No longer refused, unless a word such as `api_key:` stands before them: dummy values that are no real token, `sk-` followed by hex digits only, a few other `sk-` keys of a provider without a rule, and old Slack session tokens (`xoxs-`).
