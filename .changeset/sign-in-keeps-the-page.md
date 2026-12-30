---
"@radoslavirha/ui-auth": minor
"knowledge-base-ui": patch
"qr-manager-ui": patch
---

Signing in and renewing the session keep the page: the part after `#` comes back, Back still leads to the page before, and `/callback` leaves a signed-in user signed in. A page can have `code` or `error` in its own address, and a token can live longer than 24 days. `AuthCallback` has no `client` prop, it uses the client of the `AuthProvider` around it, and the callback route is the path of `redirectUri`. After the login the user lands only on a page of the app's own site. `roles` holds only the strings of a list, as in the APIs.
