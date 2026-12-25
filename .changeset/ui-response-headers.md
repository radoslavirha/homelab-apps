---
"homelab-dashboard-ui": patch
"knowledge-base-ui": patch
"qr-manager-ui": patch
"@radoslavirha/nginx-runtime": patch
---

Every answer of the UI images carries `X-Content-Type-Options`, `Referrer-Policy` and a `frame-ancestors` policy. The UIs cannot be shown in a frame.
