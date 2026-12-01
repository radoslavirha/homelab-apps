---
"@radoslavirha/tsed-health": patch
"@radoslavirha/tsed-http-provider": patch
---

`HealthCheckService` and `HttpProviderService` take their configuration through an `@Opts` constructor parameter. Their builds now emit decorator metadata, where a plain config object is `Object` and DI failed with `Given token is undefined`; with `@Opts` either resolves without an override, using the defaults. Overrides that call `super(config)` are unchanged.
