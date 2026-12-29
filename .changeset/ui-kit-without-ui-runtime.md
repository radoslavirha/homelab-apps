---
"@radoslavirha/ui-runtime": minor
"@radoslavirha/ui-kit": patch
"homelab-dashboard-ui": patch
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

`RuntimeConfigError.hintFor(error)` says what to do when `config.json` cannot be used, and the app passes it to `ConfigError` as `hint`. `ui-kit` no longer depends on `ui-runtime`. The error page and the API banner look as before.
