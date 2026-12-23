---
type: guide
description: "Overview of the knowledge-base system for newcomers: what knowledge-base-api, knowledge-base-mcp and knowledge-base-ui each do, who calls what, how each signs in, and where they run."
tags: [knowledge-base, mcp, ui, auth, authentik, openknowledge, github]
---

# Knowledge bases: an overview

A knowledge base is a git repository of markdown documents. Three apps in this repo make those
repositories searchable, readable and writable:

| App | What it does | For whom |
|-----|--------------|----------|
| [`knowledge-base-api`](../apis/knowledge-base-api/README.md) | Indexes every knowledge base from its git repository into Postgres (full-text and vectors), answers search, read, link and graph queries over REST, hands out a knowledge base's skills, and commits writes back to the repository, one commit per write | The other two apps, and a person with a token |
| [`knowledge-base-mcp`](../mcp/knowledge-base-mcp/README.md) | MCP server: one endpoint per knowledge base and sign-in, with tools to search, list, read, follow links and write. It answers every tool call from the API | AI agents in MCP clients: Claude Code, Claude on the web, desktop or phone, VS Code; unattended agents in CI |
| [`knowledge-base-ui`](../ui/knowledge-base-ui/README.md) | Web page that draws the graph of links between the documents, previews a document, and opens it in OpenKnowledge or on GitHub. Only reads | People, in a browser |

Today two knowledge bases are served: `development` (cross-repository decisions, contracts and
specs) and `loxone`. To start a new one, see
[Building a knowledge base](../apis/knowledge-base-api/docs/building-a-knowledge-base.md).

## Who calls what

```mermaid
graph LR
    Browser["Browser"] -->|"OIDC sign-in"| UIClient["Authentik client\nknowledge-base-ui"]
    Browser -->|"page"| UI["knowledge-base-ui"]
    UI -->|"GET /knowledge-bases\nGET /documents/facets\nGET /documents/graph\n(user's token)"| API["knowledge-base-api"]
    MCPClient["MCP client\n(Claude Code, claude.ai)"] -->|"OAuth sign-in"| MCPClients["Authentik client\nknowledge-base-mcp-clients"]
    MCPClient -->|"MCP tools\n(user's token)"| MCP["knowledge-base-mcp"]
    MCP -->|"client_credentials token\n+ On-Behalf-Of on writes"| API
    API -->|"read, commit"| Git["GitHub: one repository\nper knowledge base"]
    API -->|"index, search"| PG["Postgres + pgvector"]
    API -->|"embeddings"| Ollama["Ollama"]
    UI -.->|"openknowledge:// or GitHub link"| OK["OpenKnowledge / GitHub"]
```

## Sign-in

Every app signs in through Authentik, and what a caller may do in a knowledge base comes from that
knowledge base's own roles, `knowledge-base-<kb>.reader`, `.editor` and `.admin`. The same roles
apply whichever way a person comes in.

| App | Who signs in | How |
|-----|--------------|-----|
| knowledge-base-ui | A person, in the browser | OIDC with PKCE through the client `knowledge-base-ui`. Only members of the group `knowledge-base-ui-user` may use the UI. The token is addressed to knowledge-base-api, and the UI shows the documents only of the knowledge bases the person holds a role in; any other one is a single grey node |
| knowledge-base-mcp | A person, through their MCP client | OAuth 2.1 (the MCP authorization spec) through the shared client registration `knowledge-base-mcp-clients`, gated by the group `knowledge-base-mcp-clients-user`. Each endpoint accepts only tokens for its own knowledge base. `reader` gets the reading tools, `editor` also `write` and `delete` |
| knowledge-base-mcp | An agent that runs unattended in CI | `client_credentials` through the client `knowledge-base-agents`, on endpoints of its own (`/development-agents`, `/loxone-agents`), because an endpoint trusts one issuer. It holds `reader` only |
| knowledge-base-api | A service or a person, with a bearer token | Trusts tokens from three Authentik issuers: `knowledge-base-ui` (people in the UI), `knowledge-base-mcp` (the MCP server itself) and `postman` (people calling it by hand). `READER` reads, `EDITOR` writes, `ADMIN` reindexes |

The MCP server never passes the caller's token on. It calls the API with its own
`client_credentials` token (client `knowledge-base-mcp`, editor in every knowledge base it serves),
and on a write it names the person in the `On-Behalf-Of` header, so the commit says who it was for.

## Where it runs

Production on server1 only; there is no sandbox, because the knowledge bases exist nowhere else.

| App | URL |
|-----|-----|
| knowledge-base-ui | `https://apps.server1.homelab.irha.cz/knowledge-base/` (LAN only) |
| knowledge-base-api | `https://api.server1.homelab.irha.cz/kb/knowledge-base` (LAN only) |
| knowledge-base-mcp | `https://mcp.irha.cz/kb/development`, `https://mcp.irha.cz/kb/loxone`; for unattended agents `…/kb/development-agents`, `…/kb/loxone-agents` |

## Opening a document

The UI links each document of a git knowledge base three ways:

- **OpenKnowledge (default):** `openknowledge://share?url=<GitHub URL of the file>`.
- **OpenKnowledge, local clone:** once you save the folder of your clone for that knowledge base
  (kept in your browser), `openknowledge://open?project=<folder>&doc=<path>`.
- **GitHub:** the file's page, always offered as the fallback.

## More

- [knowledge-base-api README](../apis/knowledge-base-api/README.md): routes, indexing, writing, rules.
- [knowledge-base-mcp README](../mcp/knowledge-base-mcp/README.md): endpoints, tools, adding a knowledge base to the MCP server.
- [knowledge-base-ui README](../ui/knowledge-base-ui/README.md): the graph, links, runtime config.
- [Building a knowledge base](../apis/knowledge-base-api/docs/building-a-knowledge-base.md): how to lay out a repository.
