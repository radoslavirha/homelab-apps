---
type: reference
description: "Who talks to whom: a diagram of every app, its callers and its external systems, and a table of what each app depends on."
tags: [iot, auth, observability, authentik, mqtt, mongodb, miot, loxone, unifi]
---

# Who talks to whom

How the apps of this repository connect to each other, to their callers and to external systems; what one app does and
how to call it is in its README, listed in the [root README](../README.md).

```mermaid
graph LR
    Map["LaskaKit map"]
    HA["Loxone or another controller"]
    Scanner["Phone, QR scanner"]
    Person["Person in a browser"]

    subgraph UIs
        QRU["qr-manager-ui"]
        Dash["homelab-dashboard-ui"]
    end

    subgraph Backends
        IMA["interactive-map-feeder-api"]
        MBA["miot-bridge-api"]
        QRA["qr-manager-api"]
    end

    Person --> UIs
    Map -->|"GET /data-sources/{source}/cities/iot"| IMA
    IMA -->|"radar and map images"| CHMI["ČHMÚ"]

    HA -->|"REST"| MBA
    HA <-->|"commands, responses, notifications"| MQTT["MQTT broker"]
    MQTT <--> MBA
    MBA <-->|"MIoT over UDP"| Xiaomi["Xiaomi devices"]
    MBA -->|"device specification"| Spec["miot-spec.org"]
    MBA --> Mongo[("MongoDB")]

    Scanner -->|"GET /r/{slug}"| QRA
    QRU -->|"/qr-codes"| QRA
    QRA --> Mongo

    Dash -->|"static DNS records"| UniFi["UniFi controller"]

    IdP["Identity provider"]
    Map -->|"token"| IdP
    QRU -->|"sign-in"| IdP
    Backends -->|"signing keys"| IdP
    Backends -->|"traces, metrics"| OTLP["OTLP collector"]
```

## External dependencies

| App | System | Protocol | Purpose |
|-----|--------|----------|---------|
| All APIs and MCP servers | Identity provider | HTTPS | Keys to verify tokens |
| All APIs and MCP servers | OTLP collector | OTLP over HTTP | Traces and metrics, where enabled. Logs go to stdout |
| `interactive-map-feeder-api` | ČHMÚ portal (`produkty.chmi.cz`) | HTTPS | Map, cities and borders images |
| `interactive-map-feeder-api` | ČHMÚ open data (`opendata.chmi.cz`) | HTTPS | Radar image |
| `miot-bridge-api` | Xiaomi devices on the LAN | MIoT over UDP | Reads and sets properties, runs actions |
| `miot-bridge-api` | `miot-spec.org` | HTTPS | Device specification |
| `miot-bridge-api` | MQTT broker | MQTT | Commands in; responses and notifications out |
| `miot-bridge-api` | MongoDB | TCP | Devices, notifications, property overrides |
| `qr-manager-api` | MongoDB | TCP | QR codes |
| `qr-manager-ui` | `qr-manager-api` | HTTP | Lists, creates and edits QR codes |
| `qr-manager-ui` | Identity provider | HTTPS | Sign-in |
| `homelab-dashboard-ui` | UniFi controller | HTTPS, through the UI's own nginx, which adds the key | Static DNS records |
