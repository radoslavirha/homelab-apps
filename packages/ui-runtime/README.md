---
type: component
component: "@radoslavirha/ui-runtime"
description: "Headless runtime primitives for the browser apps: loading and validating config.json and modelling backend reachability."
tags: [ui, config, validation]
---

# @radoslavirha/ui-runtime

Headless runtime primitives for the browser apps: loading and validating
`config.json`, and modelling whether the backend is reachable. **No JSX** — the
visual layer is [`@radoslavirha/ui-kit`](../ui-kit/README.md). Neither depends on the
other: the app passes the status and the advice on. That also lets a non-React consumer
use the status model.

## Runtime config

One Zod schema per app, used in two places from the same source file:

```ts
// src/runtime/RuntimeConfig.ts
export const RuntimeConfigSchema = z.object({
    apiBaseURL: httpUrl().transform(stripTrailingSlash),
    basePath: absolutePath().default('/')
});
export type RuntimeConfig = z.infer<typeof RuntimeConfigSchema>;
```

1. **Browser** — `loadRuntimeConfig({ schema })` fetches, parses and validates.
2. **Pod start** — `runConfigValidatorCli(schema, process.argv[2])`, bundled by
   esbuild into an `<app>-config-validator` image, run as an initContainer by the
   `app` chart before the app container starts.

Two build outputs, one source of truth. Nothing restates the rules in shell, jq
or JSON Schema.

### Use `httpUrl()`, not `z.url()`

`z.url()` accepts `"localhost:4002"` — `new URL("localhost:4002")` parses as
protocol `localhost:` with pathname `4002`. That is precisely the typo worth
catching, so `httpUrl()` constrains the protocol to `http`/`https`. It also refuses a user name or a
password in the address, because a browser sends no `fetch` there. `absolutePath()` refuses `//` at
the start, which names a host.

### What to do about a config that cannot be used

`loadRuntimeConfig` rejects with a `RuntimeConfigError`, whose `reason` says what went wrong.
`RuntimeConfigError.hintFor(error)` is the advice for that reason, and `undefined` for any other
error. The app passes it to `ConfigError` of `ui-kit`. A web page instead of the file (`web-page`) is
told apart from a file that is no valid JSON (`not-json`): the server answers a missing file with the app.

### Error messages must not leak values

A config file may hold a value that was put there by mistake, such as an API key, and
validator output goes to pod logs and on to Loki. Zod's `prettifyError` reports paths and expected
types, never received values — `validateConfigFile.spec.ts` pins this with a
sentinel fixture. Keep it that way if you add custom messages.

## API status

Failure state is derived from **real requests**, not from polling a health
endpoint: a poll repeats what the app's own requests already tell, as one more
permanent request per open tab. The app's API client classifies each outcome and
reports it:

```ts
const { status, report } = useApiStatus();
// in the client, after every request:
report(classifyResponse(response));   // or classifyError() if fetch rejected
```

| Outcome | Status | Means |
|---|---|---|
| `401` | `unauthenticated` | Nobody is signed in, or the session has ended. Signing in again helps |
| `403` | `forbidden` | The user is known and lacks the permission. Signing in again does not help |
| Any other `4xx` | `ok` | The backend answered, the request was wrong |
| `5xx` | `degraded` | The backend answered, with a fault of its own |
| The request failed, or the browser is offline | `unreachable` | No answer came |

`recoveryProbe` is a request that finds out whether the backend is back. It runs **only while
the status is not `ok`**, with exponential backoff, stops on the first success and pauses while
the tab is hidden. Set it, and let a page whose load failed load again after a recovery: then
nobody has to reload by hand. When the backend asks for a token, the probe has to send it.
Without `recoveryProbe`, the status changes with the next request of the app.
