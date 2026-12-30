---
"@radoslavirha/nginx-runtime": minor
"@radoslavirha/ui-runtime": patch
"@radoslavirha/ui-auth": patch
"@radoslavirha/ui-kit": patch
"homelab-dashboard-ui": patch
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

The packages of the browser apps work from another repository. `ui-runtime`, `ui-auth` and `ui-kit` compile with `erasableSyntaxOnly`, `exactOptionalPropertyTypes` and without the types of Vite, and their archives hold no specs. `nginx-runtime` has the hook that takes the slash off the end of `NGINX_BASE_PATH`, and its hooks stay executable in the archive. The texts for a missing `config.json` name no particular deployment.
