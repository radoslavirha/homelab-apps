---
"knowledge-base-ui": minor
---

Sign in with your own API key in a deployment with no IdP: `auth.type: "local-api-key"` in `config.json` shows a sign-in form, tries the key against the API and remembers it in the browser until you log out. It replaces the nginx API proxy, so `API_UPSTREAM` and `API_KEY_FILE` are gone. A deployment that used them points `apiBaseURL` to the API itself before it updates and, when that is another origin, lets the gateway in front of the API answer CORS for `GET` with the `Authorization` header.
