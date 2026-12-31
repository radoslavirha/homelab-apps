---
type: component
component: interactive-map-feeder-api
description: "Fetches ČHMÚ precipitation radar, composites image layers and returns per-city RGB LED values for the LaskaKit interactive map of the Czech Republic."
tags: [weather, iot, auth, authentik, health, http-client, resilience]
---

# interactive-map-feeder-api

Fetches precipitation radar data from ČHMÚ (Czech Hydrometeorological Institute), composites multiple image layers (radar, surface, city markers, borders), and returns per-city RGB LED values for the [LaskaKit Interactive Map of Czech Republic](https://www.laskakit.cz/laskakit-interaktivni-mapa-cr-ws2812b/).

## Authentication

**Every route requires a bearer token**, and there is exactly one trust domain: `IDP`. `/health*` stays
open for the Kubernetes probes. `@Authenticate(AuthMethod.Idp)` sits on the controller class, and every
route inherits it.

The map signs in against the same identity provider as a person, with a client of its own: it requests a
token with the `client_credentials` grant and sends it as `Authorization: Bearer`. For this API that is
not a different kind of authentication, so a device is **one more row in `auth.IDP.trustedIssuers`** and
costs no code: the issuer of the device's own application, the audience its tokens carry, and that
issuer's JWKS. No role is read; issuer and audience carry the whole decision.

If a route ever has to admit the map and refuse a person, that is `@RequireRoles` on a role the map's
service account holds, not a second trust domain: with one, the next device would need a change in this
repository.

Nothing here protects a secret: every route is a read of public ČHMÚ data. What the token buys is that
the surface is not anonymous, and that a leaked credential can be revoked at the identity provider,
because the map has an application of its own.

## Consumed By

- LaskaKit hardware: polls `GET /data-sources/radar/cities/iot` on its own interval

## External Dependencies

| System | Protocol | Purpose |
|--------|----------|---------|
| ČHMÚ Portal (`produkty.chmi.cz`) | HTTPS GET | Surface map, cities overlay, borders overlay |
| ČHMÚ OpenData (`opendata.chmi.cz`) | HTTPS GET | Radar PNG |

## Configuration

Every key with its type, default and meaning: [CONFIGURATION.md](./CONFIGURATION.md), generated from the configuration schema.

## Configuration (externalApis)

The API reads ČHMÚ hosts from `externalApis` (no hardcoded base URLs in services/endpoints).
Update the ConfigMap first, then roll image updates.

Keep `minimumCalls` on both entries. The map calls ČHMÚ far less than once per second, so without it
no breaker ever opens and `/health` reports `pass` throughout an outage.

```json
{
  "externalApis": {
    "CHMI_PORTAL": {
      "baseURL": "https://produkty.chmi.cz",
      "resilience": {
        "timeout": { "ms": 10000 },
        "retry": { "count": 2, "backoffMs": 500 },
        "circuitBreaker": { "minimumCalls": 5 }
      },
      "logging": {
        "enabled": true,
        "stack": false
      },
      "retriableStatusCodes": [500, 502, 503, 504, 429, 408]
    },
    "CHMI_OPENDATA": {
      "baseURL": "https://opendata.chmi.cz",
      "resilience": {
        "timeout": { "ms": 10000 },
        "retry": { "count": 2, "backoffMs": 500 },
        "circuitBreaker": { "minimumCalls": 5 }
      },
      "logging": {
        "enabled": true,
        "stack": false
      },
      "retriableStatusCodes": [500, 502, 503, 504, 429, 408]
    }
  }
}
```

## REST API

| Method | Path | Description |
|--------|------|-------------|
| GET | `/data-sources/list` | Available data sources |
| GET | `/data-sources/:dataSource/cities` | Cities with RGB color from data source. `radius` query param (km, default 2.5, 0–100; `null`, non-numeric or out of range → `400`) |
| GET | `/data-sources/:dataSource/cities/iot` | Same as above, reduced response (IoT-optimized payload) |
| GET | `/data-sources/:dataSource/image` | Composited PNG image with city markers |

`dataSource` enum: `radar` (only currently implemented source).

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health/live` | Liveness. Always `200` — no dependency I/O, by design |
| GET | `/health/ready` | Readiness. `503` when a critical dependency is down or the pod is draining |
| GET | `/health` | Full report: `{ status, checks }`. `200` for `pass` and `warn`, `503` for `fail` |

Checks: `upstream-apis` (**non-critical**). Readiness deliberately does not depend on the
third-party ČHMÚ APIs — failing it during an outage nobody here can fix would remove
this pod from Endpoints for no benefit. State is read passively from the circuit breakers
already guarding real traffic, those of token requests included, so `/health` degrades to `warn` while `/health/ready`
stays `200`.

Hidden from Swagger, excluded from traces and request logs. See
[`@radoslavirha/tsed-health`](https://github.com/radoslavirha/toolkit-hub/blob/main/tsed/health/README.md).

## Data Flow

```
ČHMÚ (4 separate image fetches: surface, cities overlay, borders, radar)
  → composite via sharp (resize + overlay)
  → for each city: sample radar pixels within `radius` km around city coords; only the geographic map panel is sampled; transparent (no rain) and opaque black (frame, label) and pale desaturated pixels, except the white 252,252,252 top of the scale (precipitation not reaching the ground, out-of-range grey) are ignored and the most frequent radar colour wins (LED off when none)
  → map intensity → RGB
  → return [{ id, name, lat, lng, r, g, b }]
```
