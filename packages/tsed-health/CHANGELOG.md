# @radoslavirha/tsed-health

## 0.6.0

### Minor Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `HealthRegistry.evaluate()` also returns the report, so that `HealthCheckService` no longer parses its configuration and builds the report again on every probe.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/health@0.3.0

## 0.5.1

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad)]:
  - @radoslavirha/health@0.2.1

## 0.5.0

### Minor Changes

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the unused dependency `@swc/helpers`.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb)]:
  - @radoslavirha/health@0.2.0

## 0.4.0

### Minor Changes

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

## 0.3.11

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/health@0.1.9

## 0.3.10

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.3.9

### Patch Changes

- [#497](https://github.com/radoslavirha/homelab-apps/pull/497) [`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests run against MongoDB 8.2 (the production major) through the shared `@radoslavirha/config-vitest/mongo-setup` global setup instead of `@tsed/testcontainers-mongo`'s `mongo:6.0.1`.

## 0.3.8

### Patch Changes

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `HealthCheckService` and `HttpProviderService` take their configuration through an `@Opts` constructor parameter. Their builds now emit decorator metadata, where a plain config object is `Object` and DI failed with `Given token is undefined`; with `@Opts` either resolves without an override, using the defaults. Overrides that call `super(config)` are unchanged.

## 0.3.7

### Patch Changes

- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84)]:
  - @radoslavirha/health@0.1.8

## 0.3.6

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/health@0.1.7

## 0.3.5

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/health@0.1.6

## 0.3.4

### Patch Changes

- Updated dependencies [[`8a91af3`](https://github.com/radoslavirha/homelab-apps/commit/8a91af3d580ad3357ed6f6aaace7f5f5a64e07ed)]:
  - @radoslavirha/health@0.1.5

## 0.3.3

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/health@0.1.4

## 0.3.2

### Patch Changes

- Updated dependencies [[`d70f9b3`](https://github.com/radoslavirha/homelab-apps/commit/d70f9b3cfe3a59f1bad19bd0d7cc92837254df6b)]:
  - @radoslavirha/health@0.1.3

## 0.3.1

### Patch Changes

- [#179](https://github.com/radoslavirha/homelab-apps/pull/179) [`cec1af1`](https://github.com/radoslavirha/homelab-apps/commit/cec1af19636fb4fcf5bb70b4e82a03a4cfb94f8d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `/health/ready` now runs each health check once per request (not twice) when `cacheTtlMs` is 0, so the status code and body can no longer disagree.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`042c72c`](https://github.com/radoslavirha/homelab-apps/commit/042c72c36f8e1e1bebff82a3c201eb828fe6dea3), [`1746391`](https://github.com/radoslavirha/homelab-apps/commit/1746391b5e6af6f10a1f8b98f173ad73ababd4e2), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/health@0.1.2

## 0.3.0

### Minor Changes

- [`d402b87`](https://github.com/radoslavirha/iot-miniservers/commit/d402b871c7d2f4096dc333b1a7c5e389e96778d8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bound the shutdown sequence with an optional hard deadline
  
  `createShutdownHandler` gains `hardDeadlineMs` and `onHardDeadline`. Nothing previously
  bounded the drain: a connection that never closes, or a `platform.stop()` stuck on a
  dependency, burned the whole termination grace period and ended in SIGKILL — which also
  discarded the batched spans, metrics and logs the drain produced, i.e. the exact telemetry
  that would explain the hang.
  
  Off by default. The three APIs set 10s, which fits inside their chart budget of
  preStop 10s + drain 5s < terminationGracePeriodSeconds 30s, and log
  `SERVER_SHUTDOWN_TIMEOUT` with the elapsed time before exiting non-zero.

## 0.2.1

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/health@0.1.1

## 0.2.0

### Minor Changes

- [#61](https://github.com/radoslavirha/iot-miniservers/pull/61) [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add `onStopped` to `createShutdownHandler`, run after `platform.stop()`.

  For work that must outlive the listeners without delaying the drain — flushing telemetry,
  in practice. It sits inside the re-entry guard rather than after `shutdown()` at the call
  site: on a second signal the handler returns immediately instead of awaiting the first run,
  so a call-site `await shutdown(); await flush();` would flush while the first shutdown is
  still draining. kubelet sending more than one signal is routine.

  Whatever runs here spends the pod's remaining termination budget, so it should be
  time-boxed: `preStop + drainDelayMs + teardown + onStopped` must fit inside
  `terminationGracePeriodSeconds`.
