# qr-manager-api — DEVELOPMENT

What the API does and how to call it: [README.md](./README.md). Every configuration key:
[CONFIGURATION.md](./CONFIGURATION.md).

## Run locally

Once per machine, pnpm needs the registry token: [Getting started](../../docs/README.md#getting-started).

```bash
# 1. In the repository root. .env holds NODE_AUTH_TOKEN for GitHub Packages.
set -a && . ./.env && set +a
pnpm install

# 2. The shared packages the API imports. Again after a change in packages/.
pnpm --filter="qr-manager-api^..." build

# 3. Any local MongoDB works.
docker run -d --name qr-mongo -p 27017:27017 mongo:8

# 4. Reads config/localhost.json (see below) and restarts on a change.
pnpm --filter=qr-manager-api start
```

Swagger UI is then at <http://localhost:4002/>.

`config/localhost.json` is gitignored, so a fresh clone has none and the API refuses to start. Write it
from [CONFIGURATION.md](./CONFIGURATION.md), with:

- `server.httpPort` `4002`: the dev server of `qr-manager-ui` proxies to that port;
- `mongodb.enabled` `true` and `mongodb.url` `mongodb://localhost:27017/qr-manager`;
- one entry in `auth.IDP.trustedIssuers` for the client that `qr-manager-ui` signs in with: `issuer` is
  `auth.issuer` of its [`public/config.json`](../../ui/qr-manager-ui/public/config.json), `audience` its
  `auth.clientId`, and the key is the issuer's JWKS.

With that entry a login in the UI (`pnpm --filter=qr-manager-ui dev`) sends a genuine token here, checked
by the same code as in production. The boot log names every trusted issuer with its audience: when a token
is refused, compare them with the token's `iss` and `aud` first, both must match exactly.

`config/test.json` uses an inline HS256 key instead, so the integration tests verify a real signature
without a network.

## Smoke test

`/qr-codes` answers `401` without a token. Sign in through the UI, copy the access token from the
`Authorization` header of a request in the browser's developer tools, and export it as `TOKEN`.

```bash
# Create a record; the response holds its id and slug
curl -s -X POST http://localhost:4002/qr-codes \
  -H 'Content-Type: application/json' \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"targetURL":"https://example.com","label":"Demo","type":"other"}' | jq

# List
curl -s http://localhost:4002/qr-codes -H "Authorization: Bearer $TOKEN" | jq

# Follow a printed code (no token)
curl -i http://localhost:4002/r/<slug>

# Download the image (no token)
curl -s 'http://localhost:4002/qr-codes/<id>/image?format=svg' > qr.svg
```

## Test

```bash
pnpm --filter=qr-manager-api test
```

Docker has to run: the tests start their own MongoDB. Coverage thresholds and what they leave out are in
[vitest.config.ts](./vitest.config.ts). Controllers are left out there because integration specs cover
them.

## Slugs

`QrCodeService.create` inserts with a random slug and tries again with a new one when MongoDB reports a
duplicate on the `slug` index; after `INSERT_ATTEMPTS` it answers with a conflict. A duplicate on another
index is an error at once. A slug is only four characters so that a printed code stays small, and with
hundreds of records a second attempt is already rare.
