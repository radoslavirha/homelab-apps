---
type: guide
description: "How to set the repository up on a local computer and build the Docker images of its apps."
tags: [local-dev, deployment]
---

# Documentation

## Development

### Prerequisites

- Node.js 24 or newer
- pnpm 11.26 or newer. CI and the `Dockerfile` install 11
- Docker, for the tests that start a database

### Getting started

Every `@radoslavirha/*` dependency comes from GitHub Packages, which needs a GitHub token with
`read:packages`. The `.npmrc` in the root names the registry only, so store the token in pnpm's global
config, once per machine. `read` keeps it out of the shell history:

```sh
read -rs NODE_AUTH_TOKEN    # paste the token, then Enter
pnpm config set //npm.pkg.github.com/:_authToken "$NODE_AUTH_TOKEN"
```

Then, in the root:

```sh
pnpm install
pnpm build
```

`miot-bridge-api` imports `packages/miot-device` from its build output, so build once before its first start.

Start an API or MCP server with `pnpm --filter ./<member> start`, a UI with `pnpm --filter ./<member> dev`. An API or MCP
server reads `config/localhost.json`, which Git ignores: write it first, its keys are in the app's
`CONFIGURATION.md`. A UI reads `public/config.json`, which Git ignores too: copy `public/config.example.json` and put your
hosts in. Some apps have a `DEVELOPMENT.md` with the rest.

## Docker

### Local build

The build gets the registry credentials as a secret file. Put the token into `.env` in the root as
`NODE_AUTH_TOKEN=…`, then create the secret file from it once. Git ignores both:

```sh
set -a && . ./.env && set +a
printf '@radoslavirha:registry=https://npm.pkg.github.com/\n//npm.pkg.github.com/:_authToken=%s\n' "$NODE_AUTH_TOKEN" > .npmrc.docker
```

Every app is a stage in the single root `Dockerfile`, so builds run from the repo root and
pick the app with `--target`:

```sh
docker build -t {image}:{tag} --secret id=npmrc,src=.npmrc.docker --target {app} .
docker run {image}:{tag}
```

The container stops at start without its configuration file. For a UI, mount one as
[qr-manager-ui](../ui/qr-manager-ui/DEVELOPMENT.md#run-the-production-image) shows.

`{app}` is the stage name — the app's directory name (`qr-manager-api`, `qr-manager-ui`, …),
plus `{app}-config-validator` for the UIs.

### Image rules

All apps are stages in the one root `Dockerfile`, so these hold for every image:

- API stages build `FROM runtime-base` (Node runtime only), never `FROM base` (which has pnpm).
- `runtime-base` is `gcr.io/distroless/nodejs24-debian13:nonroot` — no shell, no package manager.
- `runtime-base` owns `USER 65532`, `WORKDIR /home/app` and `NODE_ENV=production` — app stages do not repeat them, and copy with `--chown=65532:65532`. The charts in the `homelab` repo must pin the same UID.
- `CMD` keeps the OpenTelemetry preload (`--import /home/app/dist/otel/instrument.js`). Without it traces and log `trace_id`s vanish silently. On distroless the ENTRYPOINT is already the node binary, so `CMD` holds node's argv and the leading `node` word is **not** repeated.
- Debugging has no shell: `kubectl exec <pod> -- /nodejs/bin/node -e '…'` (absolute path — `node` is not on `PATH`). `fs.readdirSync` / `fs.readFileSync` / `fetch` stand in for `ls` / `cat` / `curl`.
- Build-only packages stay in `devDependencies`, since `pnpm deploy --prod` copies `dependencies` into the image.
- `dist/` carries no source maps and no compiled tests (`entry` in the app's `tsdown.config.ts` leaves specs and `src/test/` out).
- The npm auth token is only ever a build secret (`--mount=type=secret,id=npmrc`), never `ARG` or `ENV`.

Nothing checks this in CI on purpose: one Dockerfile and few hands on it do not justify a build step that can fail for its own reasons on every PR. The cluster is the backstop — pods run non-root with a read-only root filesystem, so an image that regains root fails to start rather than running privileged.
