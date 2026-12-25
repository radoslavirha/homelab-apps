---
type: reference
description: "Who talks to whom: a diagram of every app, its callers and its external systems, and a table of what each app depends on."
tags: [iot, knowledge-base, auth, observability, authentik, mqtt, mongodb, postgres, ollama, github, openknowledge, miot, loxone, unifi]
---

# Who talks to whom

How the apps of this repository connect to each other, to their callers and to external systems; what one app does and
how to call it is in its README, listed in the [root README](../README.md).

```mermaid
graph LR
    Map["LaskaKit map"]
    HA["Loxone or another controller"]
    Scanner["Phone, QR scanner"]
    MCPClient["MCP client"]
    Person["Person in a browser"]

    subgraph UIs
        QRU["qr-manager-ui"]
        KBUI["knowledge-base-ui"]
        Dash["homelab-dashboard-ui"]
    end

    subgraph Backends
        IMA["interactive-map-feeder-api"]
        MBA["miot-bridge-api"]
        QRA["qr-manager-api"]
        KBM["knowledge-base-mcp"]
        KBA["knowledge-base-api"]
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

    MCPClient -->|"MCP, one path per knowledge base"| KBM
    KBM -->|"/search, /documents, /documents/{list,links,graph}, /conventions, /skills"| KBA
    KBUI -->|"/knowledge-bases, /documents, /documents/{facets,graph}"| KBA
    KBUI -.->|"links"| Open["OpenKnowledge, GitHub"]
    KBA --> PG[("Postgres with pgvector")]
    KBA -->|"embeddings"| Ollama["Ollama"]
    KBA -->|"read, commit"| GitHub["GitHub API"]

    Dash -->|"static DNS records"| UniFi["UniFi controller"]

    IdP["Identity provider"]
    Map -->|"token"| IdP
    MCPClient -->|"sign-in"| IdP
    QRU -->|"sign-in"| IdP
    KBUI -->|"sign-in"| IdP
    KBM -->|"own token"| IdP
    Backends -->|"signing keys"| IdP
    Backends -->|"traces, metrics"| OTLP["OTLP collector"]
```

`knowledge-base-mcp` never passes a caller's token on: it calls the API with its own, and names the person on a write.

## External dependencies

| App | System | Protocol | Purpose |
|-----|--------|----------|---------|
| All APIs and MCP servers | Identity provider | HTTPS | Keys to verify tokens |
| All APIs and MCP servers | OTLP collector | OTLP over HTTP | Traces and metrics, where enabled. Logs go to stdout |
| `interactive-map-feeder-api` | ČHMÚ portal (`intranet.chmi.cz`) | HTTPS | Map, cities and borders images |
| `interactive-map-feeder-api` | ČHMÚ open data (`opendata.chmi.cz`) | HTTPS | Radar image |
| `knowledge-base-api` | Postgres with pgvector | TCP | Index, search, migrations, indexing lock |
| `knowledge-base-api` | Ollama | HTTP | Embeds chunks and questions |
| `knowledge-base-api` | GitHub API | HTTPS | Reads each knowledge base, commits writes |
| `knowledge-base-mcp` | `knowledge-base-api` | HTTP | Every tool and skill |
| `knowledge-base-mcp` | Identity provider | HTTPS | Its own token for the API |
| `knowledge-base-ui` | `knowledge-base-api` | HTTP | Graph, facets, document preview |
| `knowledge-base-ui` | Identity provider | HTTPS | Sign-in |
| `knowledge-base-ui` | OpenKnowledge, GitHub | `openknowledge://` and HTTPS links | Opens a document |
| `miot-bridge-api` | Xiaomi devices on the LAN | MIoT over UDP | Reads and sets properties, runs actions |
| `miot-bridge-api` | `miot-spec.org` | HTTPS | Device specification |
| `miot-bridge-api` | MQTT broker | MQTT | Commands in; responses and notifications out |
| `miot-bridge-api` | MongoDB | TCP | Devices, notifications, property overrides |
| `qr-manager-api` | MongoDB | TCP | QR codes |
| `qr-manager-ui` | `qr-manager-api` | HTTP | Lists, creates and edits QR codes |
| `qr-manager-ui` | Identity provider | HTTPS | Sign-in |
| `homelab-dashboard-ui` | UniFi controller | HTTPS, through the UI's own nginx, which adds the key | Static DNS records |
