---
"homelab-dashboard-ui": patch
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

Build the image on the official `nginx:1.31-alpine` instead of `nginxinc/nginx-unprivileged`, so nginx releases arrive as soon as the official image has them. It still runs as UID 101 on port 8080, so a deployment needs no change.
