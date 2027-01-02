---
type: guide
description: "How to set the repository up on a local computer, what CI checks for a change, and how to build the Docker images of the apps."
tags: [local-dev, ci, deployment]
---

# Documentation

## Development

### Prerequisites

- Node.js 24 or newer
- pnpm 11.26 or newer. It switches to the version in `packageManager` of the root `package.json` by itself, in CI and in
  the image builds too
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

Start an API with `pnpm --filter ./<member> start`, a UI with `pnpm --filter ./<member> dev`. An API reads
`config/localhost.json`, which Git ignores: write it first, its keys are in the app's `CONFIGURATION.md`. A UI reads
`public/config.json`, which Git ignores too: copy `public/config.example.json` and put your hosts in. Some apps have a
`DEVELOPMENT.md` with the rest.

### What CI checks

Turborepo decides it, by `turbo.jsonc` and the dependencies of the members. It finds a new member by itself, which only needs
scripts with the names `build`, `lint` and `test`.

- **A push to a branch** builds, lints and tests each member that the branch affects, in a job of its own. That is a member
  with a changed file, and every member that depends on it. A new version in the lock file counts for the members that
  use it. READMEs, changelogs, files for agents, `docs/` and `deploy.json` of a member do not count.
- **A pull request** also builds the image of each affected app, without publishing it. A change of the `Dockerfile` builds
  all images and checks no member.
- **Everything** is checked and built when the change could affect any member: the `package.json` or `.npmrc` in the root,
  a new version of a package that the root depends on, such as `@radoslavirha/agent-skills`, `turbo.jsonc`, a setting in
  `pnpm-workspace.yaml`, the workflow `CI` and the actions it prepares and selects with.
- **CI passed** is the only required check. It is red when a job of `CI` is, and does not wait for the images.

A second push takes the results of what it did not touch from the cache. A result from there counts like a run. It does not
notice a container image that changed behind the same tag.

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

No job checks these rules, on purpose: a pull request only shows that the images build. The cluster is the backstop — pods run non-root with a read-only root filesystem, so an image that regains root fails to start rather than running privileged.
