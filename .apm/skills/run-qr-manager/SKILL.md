---
name: run-qr-manager
description: Start qr-manager-api and qr-manager-ui together on this computer, check that both work, look at a change in the running apps, and stop them without leaving anything behind. Use when asked to run, start, try out or demo the QR manager, or to see a change in its API or UI, or in a shared package they use, working for real rather than in tests. Not for tests, not for a deployed app.
---

# Run the QR manager locally

All commands run in the repository root. Ports: API 4002, UI 5173, MongoDB 27117.

## Prerequisites

Docker, running, and `jq` on `PATH`.

## 1. Prepare

Ports 4002 and 5173 must be free. A process there belongs to somebody else until you know better: show it to the user, do
not stop it.

```bash
lsof -nP -iTCP:4002 -iTCP:5173 -sTCP:LISTEN
```

Install and build. The apps import the packages' `dist/`, so repeat the build after a change in `packages/`.

```bash
pnpm install
pnpm --filter="qr-manager-api^..." --filter="qr-manager-ui^..." build
```

The configuration of both apps is not in git. **Keep a file that exists.** Otherwise write it, the UI's first: its example
gets the address of the identity provider, which `claude-e2e idp` prints (`~/.local/bin/claude-e2e`). Without that helper,
copy the example and put the address into `auth.issuer` by hand.

```bash
[ -f ui/qr-manager-ui/public/config.json ] || { idp=$(claude-e2e idp) && jq --arg idp "$idp" \
  '.auth.issuer |= sub("^https://[^/]+"; $idp)' \
  ui/qr-manager-ui/public/config.example.json > ui/qr-manager-ui/public/config.json; }
```

The API refuses to start without its file. The issuer and client come from the UI's, so a login there is accepted here:

```bash
[ -f apis/qr-manager-api/config/localhost.json ] || jq '{
  server: {httpPort: 4002},
  mongodb: {enabled: true, url: "mongodb://localhost:27117/qr-manager"},
  redirect: {baseURL: "http://localhost:4002/r"},
  auth: {IDP: {type: "bearer-jwt", trustedIssuers: [{
    name: "idp-local", issuer: .auth.issuer, audience: .auth.clientId, subjectKind: "human",
    key: {source: "jwks", uri: (.auth.issuer + "jwks/")}}]}}
}' ui/qr-manager-ui/public/config.json > apis/qr-manager-api/config/localhost.json
```

## 2. Start

Always a MongoDB of its own, never one that already runs on the computer: it may hold the user's data. `MONGODB_URL` wins
over the URL in `localhost.json`. `set -m` gives each app a process group of its own, which is what step 4 stops. It needs
`bash`: zsh refuses it without a terminal.

```bash
LOGS=$(mktemp -d) && echo "$LOGS"
docker run -d --rm --name qr-manager-local-mongo -p 127.0.0.1:27117:27017 mongo:8
bash -c 'set -m
MONGODB_URL=mongodb://localhost:27117/qr-manager pnpm --filter=qr-manager-api start > "$0/api.log" 2>&1 & echo $! > "$0/api.pid"
pnpm --filter=qr-manager-ui dev > "$0/ui.log" 2>&1 & echo $! > "$0/ui.pid"' "$LOGS"
```

Both answer after a few seconds. `app crashed` in `api.log` means that it waits for a change in `src/` and never comes up by
itself: the lines above it name the cause, mostly a key of `localhost.json`. Fix it, stop, start again.

## 3. Check

| Request | Expected |
| --- | --- |
| `curl -s localhost:4002/health` | `"status":"pass"`, also for `mongodb` |
| `curl -s -o /dev/null -w '%{http_code}\n' localhost:4002/qr-codes` | `401`: the API runs and wants a token |
| `curl -s -o /dev/null -w '%{http_code}\n' localhost:5173/api/qr-codes` | `401`: the UI's proxy reaches the API. `502`: the API is down |
| `curl -s -o /dev/null -w '%{http_code}\n' localhost:4002/r/abcd` | `404`: no such slug |
| `curl -s -o /dev/null -w '%{http_code}\n' localhost:5173/` | `200` |

Everything but `/r/<slug>` and a code's image needs a login. The `verifying-auth-in-browser` skill signs in at
`http://localhost:5173/`, in a browser or for a token. With a token, `POST localhost:5173/api/qr-codes` with
`{"targetURL":"https://example.com","label":"Demo","type":"other"}` answers with a `slug`, and `/r/<slug>` then gives `302`.

A change in the API's `src/` restarts it, one in the UI's `src/` shows up at once.

## 4. Stop

Stop the two process groups from the start, with `LOGS` set to the folder printed there. Ending `pnpm` alone leaves `nodemon`
and the API running. The API needs about 5 seconds to finish.

```bash
kill -- "-$(cat "$LOGS/api.pid")" "-$(cat "$LOGS/ui.pid")"
sleep 6
docker stop qr-manager-local-mongo
```

**Never stop whatever holds a port.** A port that a container publishes is held by Docker itself, so that stops Docker with
all its containers.

The container is removed with its data. Nothing of yours may be left; anything else on these ports belongs to somebody else:

```bash
lsof -nP -iTCP:4002 -iTCP:5173 -iTCP:27117 -sTCP:LISTEN
```
