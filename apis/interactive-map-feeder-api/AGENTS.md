# Instructions

What the API does, its auth model and its data flow: [README.md](./README.md).

- **The `id`s in `src/Cities.ts` are a contract with the map device,** which reads them in every response. Never renumber.
- The lowercase values of the `DataSources` enum are part of the routes (`/data-sources/radar/…`).
- `UpstreamHealthCheck` is `critical: false` and reports `warn`, never `fail`: every dependency is a third party, and
  failing readiness would turn their outage into ours.
- One trust domain, `AuthMethod.Idp`. A device is another trusted issuer in config, not a new trust domain. Restricting a
  route to a device is `@RequireRoles`, not authentication.
- Every route reads public data. There is no database and no secret in config.
