---
type: component
component: miot-bridge-api
description: "Gateway between home automation controllers (Loxone and others) and Xiaomi devices over the MIoT protocol, driven over HTTP and MQTT."
tags: [iot, miot, loxone, mqtt, mongodb, auth, health, migrations]
---

# miot-bridge-api

Gateway between home automation controllers (Loxone and others) and Xiaomi devices via the [MIoT binary protocol](https://github.com/OpenMiHome/mihome-binary-protocol/blob/master/doc/PROTOCOL.md).

Responsibilities:
- Registers devices: performs handshake, fetches MIoT spec from `miot-spec.org`, caches device capabilities
- Sends commands: `GetProperty`, `SetProperty`, `Action` — unified payload across HTTP and MQTT
- Polls device properties on interval; publishes change notifications over MQTT

## Authentication

**Every REST route requires a bearer token, and every write route also requires the role
`miot-bridge.admin`.** The four controllers — commands, devices, device notifications and
model-property overrides — all carry `@Authenticate(AuthMethod.Idp)`. `/command` requires the role on
the whole controller; the others put `@RequireRoles(AuthRole.Admin)` on each `POST` and `DELETE`, so
their `GET` routes stay open to any valid token. A new write route needs the decorator too.

Guarded routes answer `401` without a valid token, `403` when the token lacks the role, and `503` when
the token could not be verified — a JWKS fetch that failed is our problem, not the caller's, and unlike
`401` it is retriable. No response body says why; the operator-facing detail stays in the logs.

**The decorator reaches HTTP only, and commands also arrive over MQTT**
(`[prefix/]miot-bridge/device/{deviceId}/command`), which never passes through a controller. That
identity belongs to the broker — EMQX per-client credentials and topic ACLs, configured in `homelab`.
So authentication here protects a human surface and a possible future UI; on its own it is **not**
what stops an unauthorized device command.

`DeviceNotificationsController` is a child of `DevicesController` and carries its own decorator. Ts.ED
applies `UseAuth` to the class it decorates, and a child controller is a separate class — inheriting
the parent's guard is exactly the assumption that would leave those four routes open beside twelve
closed ones.

| Open route | Why |
|------------|-----|
| `/health*` | Kubernetes probes |

## Consumed By

- Loxone / other HA controllers: send commands via MQTT; receive property-change notifications over MQTT

## External Dependencies

Communication with the controllers is REST and MQTT only:

| Direction | Transport |
|-----------|-----------|
| Inbound | REST (`/command` and the management routes), MQTT command topic |
| Outbound | MQTT (command responses, property-change notifications) |

The only UDP left in this service is the outbound MIoT protocol to the devices themselves. The
inbound UDP command listener and the outbound UDP notification transport were removed — the
controllers use MQTT, and an unauthenticated datagram socket accepting device commands on the LAN was
a command path no decorator or broker ACL could reach. The outbound HTTP notification transport
(`http.notifications`) was removed too: MQTT already carries every notification. A config file that
still sets `http` boots normally and the key is ignored.

| System | Protocol | Condition | Purpose |
|--------|----------|-----------|---------|
| Xiaomi devices (LAN) | MIoT binary UDP | always | Device control, property reads |
| miot-spec.org | HTTPS GET | on device registration | Fetch device capability spec |
| MQTT broker | MQTT pub/sub | `mqtt.enabled` | Inbound commands + outbound notifications |
| MongoDB | TCP | always (`mongodb.enabled` must be `true`) | Device registry, notification subscriptions, model property overrides |

MongoDB is the only storage: a config without an enabled `mongodb` block fails at boot. The local
JSON file storage was removed; a config file that still sets `cachePath` boots normally and the key
is ignored.

## Configuration

Every key with its type, default and meaning: [CONFIGURATION.md](./CONFIGURATION.md), generated from the configuration schema.

## Configuration (externalApis)

`MiotSpecV2Endpoint` resolves its base URL from `externalApis.MIOT_SPEC`.
Apply ConfigMap changes before rolling application images.

```json
{
	"externalApis": {
		"MIOT_SPEC": {
			"baseURL": "https://miot-spec.org/miot-spec-v2",
			"resilience": {
				"timeout": { "ms": 10000 },
				"retry": { "count": 2, "backoffMs": 500 },
				"circuitBreaker": {}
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

## Configuration (logger)

`logger.requests.request.redactPaths` and `logger.requests.response.redactPaths` default to the device secret (`token`, plus `*.`/`*.*.` nested forms) so MIoT tokens never reach the request log. A configured list replaces the default; `[]` disables redaction for that body.

## REST API

| Method | Path | Description |
|--------|------|-------------|
| POST | `/devices/discover` | Handshake + capabilities — no persist |
| POST | `/devices` | Register device (handshake, fetch spec, persist) |
| GET | `/devices` | List all registered devices |
| GET | `/devices/:deviceId` | Get device by app UUID |
| DELETE | `/devices/:deviceId` | Delete registered device |
| POST | `/devices/:deviceId/notifications` | Subscribe to property changes |
| GET | `/devices/:deviceId/notifications` | List active subscriptions |
| DELETE | `/devices/:deviceId/notifications` | Delete all subscriptions for device |
| DELETE | `/devices/:deviceId/notifications/:notificationId` | Delete single subscription |
| GET | `/model-property-overrides` | List property override rules |
| POST | `/model-property-overrides` | Add property override rule |
| DELETE | `/model-property-overrides/:id` | Delete override rule |
| POST | `/command` | Send command to device (HTTP transport); `null` or wrong-typed fields (e.g. `"deviceId": "442"`) → 400 |

> `deviceId` in path = app UUID (assigned on registration). `deviceId` in command body = numeric MIoT hardware ID.

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health/live` | Liveness. Always `200` — no dependency I/O, by design |
| GET | `/health/ready` | Readiness. `503` when a critical dependency is down or the pod is draining |
| GET | `/health` | Full report: `{ status, checks }`. `200` for `pass` and `warn`, `503` for `fail` |

Checks: `mongodb` (shared, from `@radoslavirha/tsed-health/mongoose`) and `mqtt` (local) —
both **critical**, since a bridge without storage or broker cannot serve. Each reports
`pass` when not configured. The MQTT check is the only
signal a mid-life broker outage produces, since reconnects after startup are silent.

Hidden from Swagger, excluded from traces and request logs. See
[`@radoslavirha/tsed-health`](../../packages/tsed-health/README.md).

## Commands

`dist/cli.js` is a command entry point for one-off Jobs; it does not start the HTTP server. It
needs the same rendered config as the server, `mongodb` enabled.

```bash
node --import /home/app/dist/otel/instrument.js dist/cli.js migrate up
```

| Command | Description |
|---------|-------------|
| `migrate up` | Applies every pending migration in `dist/migrations/mongo/` under a lease lock (`migrations`, `migrations_lock` collections). Creates no indexes: the server still builds them at start (`autoIndex`). While no migration exists the image has no `dist/migrations/mongo/`; that reads as none, with a warning. Connects with `autoIndex: false`. Logs with `event: DB_MIGRATION` |

Exit codes: `0` done, `1` the command failed (including a config that does not parse, MongoDB
disabled or unreachable), `2` unknown command or option.

At start the server runs the same migrations by `migrations.mode`: `APPLY` (default) applies them;
`VERIFY` applies nothing and refuses to start while one is pending. A migration is a file in
`src/migrations/mongo/` that uses the raw driver it receives, never the app's code (a lint rule
enforces it); see [`@radoslavirha/tsed-migrations`](../../packages/tsed-migrations/README.md).

## MQTT

| Topic | Direction | Description |
|-------|-----------|-------------|
| `[prefix/]miot-bridge/device/{deviceId}/command` | inbound | Send command |
| `[prefix/]miot-bridge/device/{deviceId}/response` | outbound | Command response |
| `[prefix/]miot-bridge/device/{deviceId}/notifications` | outbound | Property change event (`mqtt.notifications.enabled`) |

Retained command messages are ignored (subscribed with `rh: 2`, and dropped if the broker replays them anyway).

Command payload: `{ deviceId: number, command: "service:property", operation: "GetProperty|SetProperty|Action", [value] }`

A device that publishes several services of the same type (e.g. a multi-gang switch) gets the siid appended to that service's key: `switch-2:on`, `switch-3:on`. The same holds inside a service: a property or action type published more than once gets its iid appended (`switch:mode-2`, `switch:mode-6`, `filter:reset-filter-life-1`). Unique service and property/action types keep the plain `service:property` key.

## Notification Payload

Published to the device's `notifications` topic; the device id is in the topic, not the body.

Notifications leave one at a time, at least `mqtt.notifications.publishIntervalMs` apart (default `3000`, `0` turns pacing off), because Loxone evaluates a subscription at most every 2 s and processes only the newest message, so anything older in that window is lost. A burst is queued, so 11 properties changing at once take about 30 s. A property already waiting has its value replaced rather than being sent twice. Messages wait while the broker connection is down and stay paced after it returns.

```json
{ "service:property-name": any }
```

## Shared Package

Uses `@radoslavirha/miot-device` — stateful MIoT client handling UDP socket, stamp management, and handshake per device.