# Wiring a new shared package

A package starts here, private and used with `workspace:*`, because a change then needs no release. Once its API has settled in
more than one app it moves to `toolkit-hub`, whose `package-relations` rule says what is a peer and what a dependency.

| File | What to adapt |
| --- | --- |
| `package.json` | `name: @radoslavirha/<name>`, `description`, `version: 0.1.0`, `private: true`; `main`/`exports` pointing to `dist/`. |
| `tsconfig.json` | Extends a base of `@radoslavirha/config-typescript`: `tsconfig.node.json`, `tsconfig.tsed.json` with Ts.ED, `tsconfig.react-app.json` with React. |
| `eslint.config.mjs` | Re-exports `@radoslavirha/config-eslint`. |
| `tsdown.config.ts` | Build config, copied from `miot-device`. |
| `vitest.config.ts` | Thin wrapper over `@radoslavirha/config-vitest` (`using-config-vitest` skill). |
| `src/index.ts` | Public exports. |
| `README.md` | What it does and how a consumer uses it. Optional for agents, expected for people. |

## Outside the directory

**`.github/paths-filter-packages.yaml`** — **not** `paths-filter-apps.yaml`, which is for
deployable apps only. Packages are keyed by the bare directory name:

```yaml
<name>: packages/<name>/**
```

Miss this and CI goes **silently green**: `pull_request.yaml` builds `build-package-code` from a
matrix over this file's changed keys, so a PR touching only the new package yields
`packages: []` and no build job runs at all. `scripts/check-member.sh` fails on a missing entry.

No Dockerfile stage and no `deploy.json` — packages are not deployed on their own. If the
Dockerfile's `deps` stage must build it before an app, it already does: `pnpm --filter './packages/**' run build`.
