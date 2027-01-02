---
type: agent-guide
description: "Rules for agents that hold for any task in this repository: where agent files live, checks, auth, health, telemetry, configuration and releases."
tags: [agent-guidance, tsed, testing, auth, health, observability, config, deployment, dependencies]
---

# AGENTS.md — AI Agent Instructions

pnpm monorepo of independent Ts.ED APIs (`apis/`) and React UIs (`ui/`). TypeScript as ESM on
Node.js 24, React 19 with Vite, Vitest, Changesets. The packages they share come from
[`toolkit-hub`](https://github.com/radoslavirha/toolkit-hub). A new one starts in `packages/` and moves there once its
API has settled in more than one app; `miot-device` has not.

## Where agent files live

Skills and rules written in this repository live in `.apm/`: `skills/<name>/SKILL.md` and
`instructions/<name>.instructions.md`. `apm install` copies them into `.claude/`. For another target than `claude` it
writes `.agents/` and `.github/instructions/`. Run it after cloning.

The skill of a `@radoslavirha/*` package comes with the package. `pnpm install` links it into `.claude/skills/`, always in
the installed version.

- **Never edit a file in those three folders.** They are generated and ignored by git, so the edit is lost with the
  next install. Change the source and run `apm install`.
- **A toolkit package that is new here needs `pnpm approve <package>` once,** else its skill is not linked. How that works,
  and what to do when a link is missing: `adopting-toolkit-hub` skill.
- `apm.yml` is changed through the `apm` command only. Leave `--target` out: the files of a further target go into
  `apm.lock.yaml`, and a later `apm install` does not take them out.
- A skill names under *Prerequisites* only the command-line tools that the table below lacks.
- **The conventions for code are path-scoped rules.** Claude Code loads them with the first matching file, in subagents
  too. Nothing loaded, because `.claude/rules/` is missing or you use another tool: read the matching file in
  `.apm/instructions/` before you write code.

| Rule | For |
| --- | --- |
| `typescript` | Source of every member |
| `tsed-api` | Source of APIs |
| `react-ui` | Source of UIs |
| `ui-design` | Components and stylesheets of UIs |
| `tsed-testing` | Specs of APIs and packages |
| `react-testing` | Specs of UIs |

Each `CLAUDE.md` is the one line `@AGENTS.md`. The `AGENTS.md` of a member holds only what is special there.

## Prerequisites

| Tool | Needed for | Check |
| --- | --- | --- |
| `pnpm` 12 and Node 24 | everything | `pnpm -v && node -v` |
| GitHub Packages token in pnpm's global config | `pnpm install`: `@radoslavirha/*` comes from there. Set up once per machine: [Getting started](docs/README.md#getting-started) | `pnpm view @radoslavirha/utils version` |
| Docker, running | tests with MongoDB | `docker info >/dev/null` |
| `apm` | installing the skills and rules of this repository | `apm --version` |
| `gh`, signed in | GitHub, and the `homelab` repository | `gh auth status` |

**Never bump `@radoslavirha/*` in the `pnpm-workspace.yaml` catalog by hand.** Renovate does it, and merges minor and
patch releases itself; `renovate.json` says how. Other dependencies are bumped by hand, on purpose. Packages in
`packages/` have the same scope but are used as `workspace:*`.

## Shared packages

- **What is wrong with one is fixed in `toolkit-hub`,** never with a copy or a workaround here.
- **An update reaches production only with a changeset for the apps that use the package.** Renovate's pull requests have
  none, so a merged fix waits until somebody adds one. That includes a security fix in `auth` or `tsed-auth`.
- **To try a change before its release,** build the package in `toolkit-hub`, run `pnpm pack` in its folder, and name the
  archive in `pnpm-workspace.yaml`, then `pnpm install`. Never commit it:

  ```yaml
  overrides:
    '@radoslavirha/utils': file:/absolute/path/radoslavirha-utils-0.12.0.tgz
  ```

## Checks

`<member>` is a path such as `apis/qr-manager-api`.

| For | Command |
| --- | --- |
| Types | `pnpm --filter ./<member> exec tsc --noEmit` |
| Lint | `pnpm --filter ./<member> lint` |
| Tests of one member | `pnpm --filter ./<member> test` |
| One test file | `pnpm --filter ./<member> exec vitest run src/<file>.spec.ts --coverage.enabled=false` |
| Before a pull request | `pnpm verify`: lint, build and all tests. Needs Docker |

- An app imports a package of `packages/` from its `dist/`. In a new clone or worktree run `pnpm install` and `pnpm build`
  once, and after a change in `packages/*` build that package first. `pnpm test` in the root does it by itself.
- **`pnpm build`, `pnpm lint` and `pnpm test` in the root go through Turborepo.** Where neither a member nor anything it
  depends on changed, it repeats the result from its cache. To run the tests again, use the command for one member.
- **Turborepo compares the files of the member only, and hides environment variables.** A test that reads a file outside its
  member needs it among the `inputs` in a `turbo.jsonc` of the member, and a variable belongs under `env`. Else
  the result stays the old one. [What CI checks](docs/README.md#what-ci-checks) follows from the same files.
- Without `--coverage.enabled=false` a single file fails on the coverage threshold although its tests pass.
- **A bug fix needs a test that fails without it.** Prove it with `bash scripts/check-regression-test.sh`.
- **A test run prints nothing but the reporter.** `silent: 'passed-only'` in each `vitest.config.ts` hides the log lines
  of passing tests. Any other warning (React `act()`, a library's notice) is fixed at its source. Vitest hides more when
  an agent runs it; to see everything: `env -u CLAUDECODE -u AI_AGENT pnpm vitest run --silent=false`.

## Skills

| Task | Skill |
| --- | --- |
| Adding an API, UI or package; editing the root `Dockerfile` | `adding-a-workspace-member` |
| Deploying a new app to the homelab | `onboarding-to-homelab`. **Only the user starts it:** ask them to type `/onboarding-to-homelab` |
| An app's `README.md`, `CONFIGURATION.md`, the diagram in `docs/KNOWLEDGE.md` | `updating-docs` |
| A timer, poller, listener, startup task or outbound device call | `instrumenting-entry-points` |
| Auth in a UI, an update of `@radoslavirha/react-auth`, an Authentik blueprint | `verifying-auth-in-browser` |
| Seeing a change in the QR manager's API or UI work locally | `run-qr-manager` |

**Before writing code against a `@radoslavirha/*` toolkit package, load its skill** (`using-*`, `adopting-toolkit-hub`):
it documents the current API and the traps left by renames.

**Reasons and past decisions** live in a private knowledge base, not here. Use the global `knowledge-base` skill before
you change something that looks odd or propose a design again.

## Generic apps

Docs and config descriptions of an app never name a deployment's instances, clients or hosts: use placeholders.
Deployment facts live in the `homelab` repository.

This repository is public, so examples, tests, skills and development configuration name no real host or address either:
use `example.com` and `192.0.2.0/24`. The hosts a UI needs for development go into its `public/config.json`, which is not
in git, never into `public/config.example.json`.

## Authentication

`@radoslavirha/auth` decides, `@radoslavirha/tsed-auth` guards the request: `using-auth` and `using-tsed-auth` skills. There
is no way to switch auth off: no mode, no flag, no permissive verifier. Local runs use the sandbox identity provider, tests
an inline key in `config/test.json`.

## Health checks

Every API serves `/health/live`, `/health/ready` and `/health` through `@radoslavirha/tsed-health`. Load the
`using-tsed-health` skill before touching a check: a wrong one is skipped silently.

## Instrumenting entry points

HTTP and MQTT open their own traces. **Anything else that starts work must open one itself** (timer, poller, listener,
queue consumer, `$onInit` task), or its calls become traces without a parent and its log lines lose `trace_id`. The
`instrumenting-entry-points` skill says how.

## Configuration

APIs read `config/<NODE_ENV>.json` (`localhost`, `test`) with the [config](https://www.npmjs.com/package/config) library, validated by a Zod
schema (`using-tsed-configuration` skill). `config/custom-environment-variables.json` is optional and maps environment
variables onto keys. UIs read `config.json` at start.

### Configuration backward compatibility

Configuration is a versioned contract. During a rollout a new ConfigMap can arrive before the old pods are gone, so old
and new versions read the same file.

- Add keys; remove an old one only after every workload runs a version that no longer needs it.
- Never reject unknown keys at runtime: that stops older versions. Strict on purpose are the method names under `auth`,
  where a typo would leave a route without a verifier, and the `headers` and `queryParams` entries of an HTTP provider. A
  new key there stops every version that does not know it.

### Environment-specific values come from configuration

Write every app as if several environments shared one MongoDB and one MQTT broker, **even when it is deployed to one**.
Another environment is then deploy work only, never a code change.

- **Configurable, never a literal:** whatever would collide or differ between two environments. Connection details, the
  **database name and user**, MQTT topic prefix and client id, external base URLs, auth issuers and audience.
- **Fixed is fine** inside the app's own database: collections, tables, the migrations table, advisory lock keys. Two
  environments never share one database.
- **Role names are fixed** (`<app>.reader`): they are the contract with Authentik. The token's audience tells
  environments apart.

## Doc frontmatter

`README.md`, `AGENTS.md`, `docs/*.md` and the `README.md` of every member start with YAML frontmatter; a member's
`AGENTS.md` needs none. Keep it true when the doc changes.

- `type`: `repository` (root README), `agent-guide` (AGENTS.md), `component` (a member's README), `reference`, `guide` or
  `proposal`
- `description`: one sentence on what the doc covers today
- `tags`: lowercase kebab-case, capabilities (`auth`) and systems it talks to (`mongodb`). Reuse a tag another doc has
- `component`: the package or app name, only with `type: component`

## Versioning and release

- A change that ships gets a changeset. `pnpm changeset` is interactive; otherwise write `.changeset/<slug>.md`
  by hand: frontmatter `"<package name>": patch|minor|major`, then one line.
- `.github/workflows/release.yaml` builds each app with a changeset into `ghcr.io/radoslavirha/<name>` and writes its image
  tag to the place in the `homelab` repository that the app's `deploy.json` names.
