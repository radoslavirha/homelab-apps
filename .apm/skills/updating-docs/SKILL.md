---
name: updating-docs
description: Update an app's README.md, regenerate a CONFIGURATION.md, and keep the diagram in docs/KNOWLEDGE.md true. Use when an app was added, a controller, service or configuration schema changed (also in a shared package), a CONFIGURATION.md snapshot test fails, or an app gained or lost a protocol or an external system.
---

# Update docs

## CONFIGURATION.md is generated

Every API, MCP server and UI has one, rendered from its Zod schema by `ConfigDocs.render` and pinned by a snapshot test.
Never edit it by hand.

```bash
pnpm --filter ./packages/<pkg> build     # first, when a shared package's schema changed: apps import its dist/
pnpm --filter ./<member-path> exec vitest run src/models/config/ConfigModel.spec.ts -u --coverage.enabled=false   # apis/, mcp/
pnpm --filter ./<member-path> exec vitest run src/runtime/RuntimeConfig.spec.ts -u --coverage.enabled=false       # ui/
```

- A schema change in a shared package changes the file of every app that uses it: regenerate all of them.
- Descriptions come only from `.describe()` on the field; comments are invisible. An empty description is a field
  without one.
- A default set outside the field (in a `z.preprocess`, or by the code that reads the value) is invisible too: state it
  in the description.
- `logger.*` rows come from `@radoslavirha/tsed-logger` and are fixed in toolkit-hub.
- A new app copies the test of its template member.

## What an app README answers

1. What it is for, and who uses it.
2. How to call it: routes or topics, with the role each needs. For a UI: which API it calls.
3. How to run it, or a link to its `DEVELOPMENT.md`.
4. What surprises: limits, traps, and why something is the way it is.

It links `CONFIGURATION.md` and adds only what a generated table cannot say, such as where a secret comes from or the
order of a rollout. Check every route, role, port and command against the code; run a command before writing it down.
Name no deployment's hosts, clients or instances. Frontmatter: root `AGENTS.md`, *Doc frontmatter*.

## When docs/KNOWLEDGE.md changes

Only when an app, a protocol or an external system is added or removed: then the diagram and the table of external
dependencies both change. It holds nothing else. A new app or package is also a row in the root `README.md`.
Deploying a new app is not part of this: ask the user to type `/onboarding-to-homelab`.
