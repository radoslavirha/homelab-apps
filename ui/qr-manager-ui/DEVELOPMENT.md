# qr-manager-ui — DEVELOPMENT

What the UI is for and how sign-in works: [README.md](./README.md).

## Run locally

Once per machine, pnpm needs the registry token: [Getting started](../../docs/README.md#getting-started).

```bash
# In the repository root.
pnpm install

# The shared packages the UI imports. Again after a change in packages/.
pnpm --filter="qr-manager-ui^..." build

# Once per clone, because Git ignores the copy. Put your identity provider's address into auth.issuer.
cp -n ui/qr-manager-ui/public/config.example.json ui/qr-manager-ui/public/config.json

pnpm --filter=qr-manager-ui dev      # http://localhost:5173
```

It needs a running [`qr-manager-api`](../../apis/qr-manager-api/DEVELOPMENT.md) on port 4002.

`qr-manager-api` sends no `Access-Control-*` headers, because the proxy in front of a deployment owns CORS.
A browser on `localhost:5173` would therefore refuse a direct call to `localhost:4002`, so the dev server
forwards `/api/*` there and `public/config.json` points `apiBaseURL` at `http://localhost:5173/api`. Do not
point it at `localhost:4002`, and do not add CORS to the API to make that work. `vite preview` and the image
have no such proxy.

## Why the configuration is read at start

Vite writes `import.meta.env.*` into the bundle at build time, and one image has to serve every
environment. So `main.tsx` fetches and validates `config.json` before it mounts React, and an invalid file
shows a hint that names the reason instead of a blank page.

The public path is runtime configuration too: nginx writes `<base href>` from `NGINX_BASE_PATH`, and the
router takes its base from `basePath` in `config.json`. Both have to name the same path.

## Test

```bash
pnpm --filter=qr-manager-ui test
```

Pages do not count towards the coverage threshold: `src/App.spec.tsx` runs them through the whole router
with a mocked `fetch`. Logic that is hard to reach that way belongs in a hook or in `api/`, where it can be
tested alone.

## Run the production image

Build it as [docs/README.md](../../docs/README.md#docker) describes, with `--target qr-manager-ui`. The image
holds no `config.json` on purpose, and the container stops at once without one: a missing ConfigMap must
not end in a pod that serves development defaults. Mount one:

```bash
docker run --rm -p 8080:8080 \
  -v "$PWD/ui/qr-manager-ui/public/config.json:/usr/share/nginx/html/config.json:ro" \
  qr-manager-ui:dev

curl -s http://localhost:8080/config.json
curl -sI http://localhost:8080/admin      # 200: nginx answers every app route with index.html
```

Signing in does not work there: `http://localhost:8080` is not a registered redirect URI.
