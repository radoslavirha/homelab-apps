---
description: "TypeScript conventions for every member of this monorepo: ESM imports, classes instead of functions, one class per file, enums, guards from @radoslavirha/utils. Use when writing or reviewing any TypeScript under apis, mcp, packages or ui."
applyTo: "{apis,mcp,packages,ui}/**/src/**/*.{ts,tsx}"
---

# TypeScript conventions

- **ESM** imports with an explicit `.js` extension: `import { Foo } from './Foo.js'`.
- Every class member has a visibility modifier.
- **Toolkit-hub before own logic.** Look for it in the `@radoslavirha/*` packages first, and load the package's skill.

## Classes, not functions

Logic lives in classes: a provider, or a plain class with methods where dependency injection does not reach (a library in
`packages/`, config preprocessing, state of one call such as `GithubSlugger`). No exported functions that hold logic, no
modules of arrow functions, no free helpers beside a class. The only exceptions, kept few and small:

- decorator factories (`@RequireRole(level)`), which TypeScript requires to be functions;
- Zod schema constants, and the callbacks passed inline to `z.preprocess`, `.refine` and `.transform`. A callback with
  more than one expression delegates to a class method;
- bootstrap code in `index.ts` and other entry points;
- what a framework requires to be a function: React components and hooks, a migration's `up` and `down`, Vitest's
  `setup` and `teardown`;
- short helpers inside one spec file, never exported. Shared test helpers are classes (`TestTokens`).

Older code breaks this, for example in `packages/otel`, `packages/resilience`, `packages/http-provider`, `otel/` in
`miot-bridge-api` and helpers in the UIs. It is migrated when touched, and is no model for new code.

## One class per file

The file is named after the class. This covers DTOs, response models and test doubles (`src/test/FakeX.ts`), not only
providers.

- An interface or type that only this class uses may sit beside it (`RedirectResult` next to `RedirectHandler`).
- A second class may not: no helper, no nested response model, no fake. A helper class that is not a provider gets its
  own file in a folder named for what it serves (`src/markdown/GithubSlugger.ts`).

## Enums

One enum per file, `<Name>.enum.ts`. Members and the type are `PascalCase`, **values `UPPER_SNAKE_CASE`**:

```ts
export enum ExternalApi {
    ChmiPortal = 'CHMI_PORTAL',
    ChmiOpendata = 'CHMI_OPENDATA'
}
```

- **Exception:** an enum that mirrors an external format has that format's values, whatever their casing. This covers
  the DTO enums under `endpoints/*/dto/` and `storage/*/dto/` (`MiotSpecV2PropertyAccessDTO.Read = 'read'`). The model
  enum it maps to follows the rule (`MiotSpecV2PropertyAccess.Read = 'READ'`).
- Some older enums have lowercase values (`DataSources.Radar = 'radar'`). They are migrated one at a time when there is
  an occasion, never in bulk: values are part of routes, config keys and stored data.

## Guards and helpers from `@radoslavirha/utils`

Only for members with `@radoslavirha/utils` in their `package.json`. The others, among them every UI and `packages/ui-*`, use the
raw checks.

No raw `=== undefined`, `=== null`, `typeof`, `Array.isArray`. The `using-utils` skill has the full table; most common:

| Instead of | Use |
| --- | --- |
| `x === undefined` / `x !== null` / `x == null` | `CommonUtils.isUndefined(x)` / `notNull(x)` / `isNil(x)` |
| `if (match)` on a nullable | `CommonUtils.notNull(match)` |
| `s === ''`, `s.trim() === ''`, `typeof s === 'string' && s.trim()` | `StringUtils.isNotEmpty(s)` |
| `list.length === 0` | `CommonUtils.isEmpty(list)` |
| `value ?? 'fallback'` for a config string or number | `DefaultsUtil.string` / `DefaultsUtil.number` |
| `JSON.parse(JSON.stringify(x))` | `ObjectUtils.cloneDeep(x)` |

`lint` in the APIs and MCP servers runs with `--max-warnings 0`, so a `PreferUtils` warning fails it. The linter does not
see empty strings, truthiness and `.length`: those rows hold all the same.

`map.get(key) ?? []` stays as it is: `ArrayUtils.toArray` has no overload for `T[] | undefined`.
