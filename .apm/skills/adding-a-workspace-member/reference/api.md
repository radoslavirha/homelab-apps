# Wiring a new API

Every file below must exist or the API will not start. The template already has them; adapt
each one rather than writing it from scratch.

| File | What to adapt |
| --- | --- |
| `package.json` | `name`, `description`, `version: 0.1.0`. Keep `"lint": "eslint . --max-warnings 0"`. Keep `@radoslavirha/*` and `@tsed/*` on the catalog like the other APIs. Build-only packages (`typescript`, `@radoslavirha/config-typescript`, `tsdown`, `@oxc-node/core`) stay in `devDependencies`. |
| `tsconfig.json` | Extends `@radoslavirha/config-typescript/tsconfig.tsed.json`; `composite: false`. The one place that turns on decorators and their metadata: `tsc`, tsdown, Vitest and `@oxc-node/core` all read it. |
| `eslint.config.mjs`, `nodemon.json`, `vitest.config.ts` | Usually identical across APIs. `nodemon.json` runs `src/` through `@oxc-node/core`, which reads `tsconfig.json`. |
| `tsdown.config.ts` | Identical across APIs. Keeps `unbundle: true`: migrations and commands are files of their own in `dist/`. |
| `config/localhost.json` | `server.httpPort` unique across APIs (the checker enforces it). |
| `config/test.json` | Test config, including the inline HS256 auth key. |
| `src/models/config/ConfigModel.ts` | Extends `BaseConfig`; app fields here. Include `auth: AuthConfigSchemaFactory.create(Object.values(AuthMethod))` and `health: HealthConfigSchema.optional()`. Every environment-specific value (database name and user, topic prefix, URLs) is a config field, even for a single-environment app: root AGENTS.md § Environment-specific values come from configuration. |
| `src/models/config/AuthMethod.enum.ts` | The trust domains this API accepts (`IDP`, …) — see root AGENTS.md § Authentication. |
| `src/services/ConfigService.ts` | Standard `ConfigProvider<ConfigModel>` — identical across APIs. |
| `src/providers/AuthProvider.ts`, `HealthProvider.ts`, `LoggerProvider.ts` | Hand each toolkit service its config by overriding its token. |
| `src/Server.ts` | Mounts `SwaggerController` and `HealthController` at `/`, plus `controllers/index.ts`. Imports `src/health/index.ts` for its side effect. |
| `src/health/index.ts` | Health checks. Mongo: re-export `MongoHealthCheck` from `@radoslavirha/tsed-health/mongoose`. |
| `src/index.ts` | Bootstrap — identical across APIs, including `createShutdownHandler(platform)` and `CrashHandler`. |
| `src/otel/instrument.ts` | OTel SDK preload (loaded via `node --import` in `start:prod` and the image `CMD`). |
| `deploy.json` | `gitops/helm-values/server1/apps/<name>/values-<env>.yaml` with `yamlPath: .image.tag`, for `sandbox` and `production`. `onboarding-to-homelab` creates those files. |

## Outside the directory

1. **Root `Dockerfile`** — two stages, per `reference/dockerfile.md`.
2. **`.github/paths-filter-apps.yaml`** — one line; the key is the full path:

   ```yaml
   apis/<name>: apis/<name>/**
   ```

3. **No change** to `pnpm-workspace.yaml` — the `apis/*` glob picks it up.

## MCP servers (`mcp/<name>`)

Built like an API, with these differences:

- **No Swagger** — the MCP endpoints are the server's own routes, one per `mcpServers` entry.
- **Auth per endpoint, not `AuthMethod`/`AuthProvider`**: an MCP endpoint is no controller, so the tsed-auth guard does not apply. Each `mcpServers` entry has a required `auth` (issuer, audience, key, roles per level, scopes; each tool declares its level with `@RequireRole`) and platform-mcp's OAuth resource server checks it through a verifier over `@radoslavirha/auth`'s `Authenticator` — see `mcp/knowledge-base-mcp` (`src/auth/McpTokenVerifier.ts`). `publicURL` is required: the resource identifier is it plus the endpoint path.
- **`deploy.json` is `{}` until it is deployable** — a bump of a workspace dependency versions every app, and `release.yaml` fails a released app with no `deploy.json` (and with it every other app in that release). `{}` publishes the image and updates no environment; `check-member.sh` warns on it.
- Outside the directory it needs the same as an API: the Dockerfile stages, its `.github/paths-filter-apps.yaml` line (`mcp/<name>: mcp/<name>/**`), and `config/*.json` is gitignored by the `mcp/**` rule in the root `.gitignore`.

## Tests to start with

Read `.apm/instructions/tsed-testing.instructions.md` first: providers come from DI
(`PlatformTest.create` + `PlatformTest.get`, collaborators replaced with `vi.spyOn`), never `new`.

- `Server.integration.spec.ts` asserting the expected health check **names** (a 200 from `/health` does not prove a check is registered).
- An integration suite for each controller covering the auth failure paths: forged signature, wrong audience, expired token, non-bearer scheme.
