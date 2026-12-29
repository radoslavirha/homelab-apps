# @radoslavirha/resilience

## 0.4.0

### Minor Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `timeout.ms` has to be at least 1, and `timeout.ms` and `retry.backoffMs` at most 2147483647. A timeout of 0 refused every call, and Node fires a longer timer at once, so no such value ever worked.

## 0.3.1

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.

## 0.3.0

### Minor Changes

- [#600](https://github.com/radoslavirha/homelab-apps/pull/600) [`cc40a49`](https://github.com/radoslavirha/homelab-apps/commit/cc40a496d22b8b2946fe3b9a24698f63d6dce9be) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A circuit breaker can open at low call rates with the new `circuitBreaker.minimumCalls` key, so `/health` reports a ČHMÚ outage once the key is set.

## 0.2.7

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Describe every configuration field with `.describe()`, so generated configuration references (`ConfigDocs.render`) explain them.

## 0.2.6

### Patch Changes

- [#402](https://github.com/radoslavirha/homelab-apps/pull/402) [`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `execute` takes an optional third argument: `{ retry: false }` runs the work once, whatever `retry.count` says. The circuit breaker still counts it and the timeout still bounds it.

## 0.2.5

### Patch Changes

- [#394](https://github.com/radoslavirha/homelab-apps/pull/394) [`4cff1d9`](https://github.com/radoslavirha/homelab-apps/commit/4cff1d92dd56689bd05694bc697dd3c7bef3acaf) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A parent abort now rejects a call queued behind the half-open circuit-breaker trial immediately instead of after the trial settles.

## 0.2.4

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

## 0.2.3

### Patch Changes

- [#246](https://github.com/radoslavirha/homelab-apps/pull/246) [`663d4c8`](https://github.com/radoslavirha/homelab-apps/commit/663d4c8d756157cf23296c89ac1820ce0cb10971) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A half-open circuit breaker trial that times out now keeps the breaker open instead of closing it, even when `shouldHandle` ignores timeouts.

- [#261](https://github.com/radoslavirha/homelab-apps/pull/261) [`b5893aa`](https://github.com/radoslavirha/homelab-apps/commit/b5893aa9e781fbd6d8dc89cb2bcaa12687462c47) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A call that started before the circuit breaker opened no longer reopens a half-open breaker when its client cancels or it times out.

## 0.2.2

### Patch Changes

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

## 0.2.1

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

## 0.2.0

### Minor Changes

- [#54](https://github.com/radoslavirha/iot-miniservers/pull/54) [`ccb17cc`](https://github.com/radoslavirha/iot-miniservers/commit/ccb17cc3238db60ecd521ce7606bd2687c580603) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add transport-agnostic resilience (timeout, retry, circuit breaker) with AbortSignal support.

  - `@radoslavirha/resilience`: new package. cockatiel-backed `createResiliencePolicy` /
    `ResiliencePolicyFactory` wrapping any `(signal) => Promise<T>`, composed as
    retry → circuit breaker → timeout, plus `combineSignals` and re-exported error guards
    (`isBrokenCircuitError`, `isTaskCancelledError`).
  - `@radoslavirha/tsed-resilience`: new package. A `@RequestSignal()` parameter decorator that
    injects an `AbortSignal` tied to the HTTP request lifecycle, usable from `SINGLETON`
    controllers, plus `getRequestSignal(ctx)` for middlewares.
  - `@radoslavirha/http-provider`: **config shape changed** — `axios-retry` and the `retry` entry
    are replaced by an optional `resilience` section (timeout + retry + circuit breaker). Retry is
    now **opt-in** (`retry.count` defaults to `0`, previously `3`), and the retriable statuses
    moved from `retry.statusCodes` to a top-level `retriableStatusCodes` (default
    `[500, 502, 503, 504]`). The factory parses each entry through `HttpProviderEntrySchema`, so
    Zod supplies every default.
  - `qr-manager-api`: wires the redirect path (`RedirectController` → `QrCodeService` →
    `QrCodeMongoRepository.findBySlug`) through a resilience policy + `maxTimeMS`, cancelled by
    the request-lifecycle signal.
