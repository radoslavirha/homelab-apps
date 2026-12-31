---
type: repository
description: "pnpm monorepo of small Node.js APIs, MCP servers and React UIs, run in the homelab."
tags: [tsed, ui, mcp]
---

# Homelab apps

Small Node.js APIs, MCP servers and React UIs.

- [Who talks to whom](docs/KNOWLEDGE.md): diagram and external systems
- [Development](docs/README.md): install, run, build an image
- [Contributing](.github/CONTRIBUTING.md)

## Apps

| Name | What it does |
|------|--------------|
| [homelab-dashboard-ui](ui/homelab-dashboard-ui/README.md) | Tiles for homelab services, read from UniFi DNS records |
| [interactive-map-feeder-api](apis/interactive-map-feeder-api/README.md) | Turns ČHMÚ precipitation radar into LED colours for the LaskaKit map |
| [miot-bridge-api](apis/miot-bridge-api/README.md) | Controls Xiaomi devices over REST and MQTT |
| [qr-manager-api](apis/qr-manager-api/README.md) | QR codes whose target can change after printing |
| [qr-manager-ui](ui/qr-manager-ui/README.md) | Admin UI for `qr-manager-api` |

The API, MCP server and UI for knowledge bases kept in git live in
[knowledge-base-apps](https://github.com/radoslavirha/knowledge-base-apps).

## Packages

The packages the apps share live in [toolkit-hub](https://github.com/radoslavirha/toolkit-hub) and come from GitHub
Packages. A new one starts here and moves there once its API has settled in more than one app:

| Name | What it does |
|------|--------------|
| [miot-device](packages/miot-device/README.md) | Client for Xiaomi devices over MIoT |
