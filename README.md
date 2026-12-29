---
type: repository
description: "pnpm monorepo of small Node.js APIs, MCP servers, React UIs and the shared packages they use, run in the homelab."
tags: [tsed, ui, mcp]
---

# Homelab apps

Small Node.js APIs, MCP servers and React UIs, and the packages they share.

- [Who talks to whom](docs/KNOWLEDGE.md): diagram and external systems
- [Development](docs/README.md): install, run, build an image
- [Contributing](.github/CONTRIBUTING.md)

## Apps

| Name | What it does |
|------|--------------|
| [homelab-dashboard-ui](ui/homelab-dashboard-ui/README.md) | Tiles for homelab services, read from UniFi DNS records |
| [interactive-map-feeder-api](apis/interactive-map-feeder-api/README.md) | Turns ČHMÚ precipitation radar into LED colours for the LaskaKit map |
| [knowledge-base-api](apis/knowledge-base-api/README.md) | Indexes, searches and writes knowledge bases kept in git |
| [knowledge-base-mcp](mcp/knowledge-base-mcp/README.md) | The same knowledge bases for MCP clients |
| [knowledge-base-ui](ui/knowledge-base-ui/README.md) | Graph of the links between their documents |
| [miot-bridge-api](apis/miot-bridge-api/README.md) | Controls Xiaomi devices over REST and MQTT |
| [qr-manager-api](apis/qr-manager-api/README.md) | QR codes whose target can change after printing |
| [qr-manager-ui](ui/qr-manager-ui/README.md) | Admin UI for `qr-manager-api` |

## Packages

Where a package and its `tsed-` twin both exist, the first knows no framework and the second wires it into Ts.ED.

| Name | What it does |
|------|--------------|
| [auth](packages/auth/README.md) | Verifies inbound tokens and decides |
| [health](packages/health/README.md) | Health checks and their report |
| [http-provider](packages/http-provider/README.md) | HTTP clients from configuration, with auth and resilience |
| [miot-device](packages/miot-device/README.md) | Client for Xiaomi devices over MIoT |
| [nginx-runtime](packages/nginx-runtime/README.md) | nginx files the UI images share |
| [otel](packages/otel/README.md) | OpenTelemetry start-up, span wrappers, job metrics |
| [resilience](packages/resilience/README.md) | Timeout, retry, circuit breaker |
| [tsed-auth](packages/tsed-auth/README.md) | Request guard and its decorators |
| [tsed-health](packages/tsed-health/README.md) | Probe endpoints and graceful shutdown |
| [tsed-http-provider](packages/tsed-http-provider/README.md) | Injectable clients from `externalApis` |
| [tsed-migrations](packages/tsed-migrations/README.md) | Database migrations for MongoDB and PostgreSQL |
| [tsed-request-signal](packages/tsed-request-signal/README.md) | Cancels work when the HTTP request ends |
| [ui-auth](packages/ui-auth/README.md) | Login for the UIs |
| [ui-kit](packages/ui-kit/README.md) | Page shell, theme and shared components for the UIs |
| [ui-runtime](packages/ui-runtime/README.md) | Loads `config.json`, tracks whether the API answers |
