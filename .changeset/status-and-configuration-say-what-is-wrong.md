---
"@radoslavirha/ui-runtime": minor
"@radoslavirha/ui-kit": minor
"homelab-dashboard-ui": patch
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

The status banner and the error page say what is wrong. A `403` has its own status `forbidden` and tells the user that the permission is missing. The banner no longer says "retrying", and it stays away when the browser comes back online after the API has recovered. A web page instead of `config.json` has the reason `web-page` and its own advice, `not-json` is a file that is cut off or has a syntax error. `httpUrl()` refuses a user name and a password in the address, `absolutePath()` refuses `//` and `/\` at the start. A schema that throws counts as an invalid configuration.
