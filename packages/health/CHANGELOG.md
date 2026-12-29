# @radoslavirha/health

## 0.3.0

### Minor Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `HealthRegistry.evaluate()` also returns the report, so that `HealthCheckService` no longer parses its configuration and builds the report again on every probe.

## 0.2.1

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.

## 0.2.0

### Minor Changes

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.

## 0.1.9

### Patch Changes

- Updated dependencies [[`cc40a49`](https://github.com/radoslavirha/homelab-apps/commit/cc40a496d22b8b2946fe3b9a24698f63d6dce9be)]:
  - @radoslavirha/resilience@0.3.0

## 0.1.8

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Describe every configuration field with `.describe()`, so generated configuration references (`ConfigDocs.render`) explain them.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84)]:
  - @radoslavirha/resilience@0.2.7

## 0.1.7

### Patch Changes

- Updated dependencies [[`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1)]:
  - @radoslavirha/resilience@0.2.6

## 0.1.6

### Patch Changes

- Updated dependencies [[`4cff1d9`](https://github.com/radoslavirha/homelab-apps/commit/4cff1d92dd56689bd05694bc697dd3c7bef3acaf)]:
  - @radoslavirha/resilience@0.2.5

## 0.1.5

### Patch Changes

- [#336](https://github.com/radoslavirha/homelab-apps/pull/336) [`8a91af3`](https://github.com/radoslavirha/homelab-apps/commit/8a91af3d580ad3357ed6f6aaace7f5f5a64e07ed) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Reject a `checkTimeoutMs` above 2^31 - 1 ms at boot instead of silently turning it into a 1 ms deadline.

## 0.1.4

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/resilience@0.2.4

## 0.1.3

### Patch Changes

- [#237](https://github.com/radoslavirha/homelab-apps/pull/237) [`d70f9b3`](https://github.com/radoslavirha/homelab-apps/commit/d70f9b3cfe3a59f1bad19bd0d7cc92837254df6b) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The health report now lists every check even when two checks share a name; later duplicates appear as `name#2`, `name#3`, so a failing check is no longer hidden.
- Updated dependencies [[`663d4c8`](https://github.com/radoslavirha/homelab-apps/commit/663d4c8d756157cf23296c89ac1820ce0cb10971), [`b5893aa`](https://github.com/radoslavirha/homelab-apps/commit/b5893aa9e781fbd6d8dc89cb2bcaa12687462c47)]:
  - @radoslavirha/resilience@0.2.3

## 0.1.2

### Patch Changes

- [#228](https://github.com/radoslavirha/homelab-apps/pull/228) [`042c72c`](https://github.com/radoslavirha/homelab-apps/commit/042c72c36f8e1e1bebff82a3c201eb828fe6dea3) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A check throwing an error with a non-string name no longer makes every later health evaluation reject.

- [#231](https://github.com/radoslavirha/homelab-apps/pull/231) [`1746391`](https://github.com/radoslavirha/homelab-apps/commit/1746391b5e6af6f10a1f8b98f173ad73ababd4e2) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Health result cache now expires on a monotonic clock, so a backwards wall-clock step no longer serves a stale readiness result.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/resilience@0.2.2

## 0.1.1

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/resilience@0.2.1
