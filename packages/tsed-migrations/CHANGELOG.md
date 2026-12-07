# @radoslavirha/tsed-migrations

## 0.2.1

### Patch Changes

- [#484](https://github.com/radoslavirha/homelab-apps/pull/484) [`e98adce`](https://github.com/radoslavirha/homelab-apps/commit/e98adceb80ca83071233a20732446a7b6e718ccf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests for the lease lock and the order check; coverage thresholds raised to match.

## 0.2.0

### Minor Changes

- [#478](https://github.com/radoslavirha/homelab-apps/pull/478) [`c4339fb`](https://github.com/radoslavirha/homelab-apps/commit/c4339fb55dbf7116b71a2169c217c0b03e7f833f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New package: forward-only database migrations for Ts.ED apps, with a MongoDB engine on umzug (lease lock, order check, create-only index reconcile) and a boot step that applies or verifies.
