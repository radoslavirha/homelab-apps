---
type: guide
description: "Overview of the knowledge-base system for newcomers: what knowledge-base-api, knowledge-base-mcp and knowledge-base-ui each do, who calls what, how each signs in, and where deployment facts are."
tags: [knowledge-base, mcp, ui, auth, authentik, openknowledge, github]
---

# Knowledge bases: an overview

A knowledge base is a git repository of markdown documents. Three apps in this repo make those
repositories searchable, readable and writable:

| App | What it does | For whom |
|-----|--------------|----------|
| [`knowledge-base-api`](../apis/knowledge-base-api/README.md) | Indexes every knowledge base from its git repository into Postgres (full-text and vectors), answers search, read, link and graph queries over REST, hands out a knowledge base's skills, and commits writes back to the repository, one commit per write | The other two apps, and a person with a token |
| [`knowledge-base-mcp`](../mcp/knowledge-base-mcp/README.md) | MCP server: one endpoint per knowledge base, with tools to search, list, read, follow links and write. It answers every tool call from the API | AI agents in MCP clients: Claude Code, Claude on the web, desktop or phone, VS Code |
| [`knowledge-base-ui`](../ui/knowledge-base-ui/README.md) | Web page that draws the graph of links between the documents, previews a document, and opens it in OpenKnowledge or on GitHub. Only reads | People, in a browser |

Which knowledge bases are served is configuration; the apps know none by name. Below, `<kb>` stands for
a knowledge base's id. To start a new one, see
[Building a knowledge base](../apis/knowledge-base-api/docs/building-a-knowledge-base.md).

## Who calls what

```mermaid
graph LR
    Browser["Browser"] -->|"OIDC sign-in"| UIClient["Authentik client\nof the UI"]
    Browser -->|"page"| UI["knowledge-base-ui"]
    UI -->|"GET /knowledge-bases\nGET /documents/facets\nGET /documents/graph\n(user's token)"| API["knowledge-base-api"]
    MCPClient["MCP client\n(Claude Code, claude.ai)"] -->|"OAuth sign-in"| MCPClients["Authentik client\nshared by MCP clients"]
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
| knowledge-base-ui | A person, in the browser | OIDC with PKCE through the UI's own client, which can be limited to a group. The token is addressed to knowledge-base-api, and the UI shows the documents only of the knowledge bases the person holds a role in; any other one is a single grey node |
| knowledge-base-mcp | A person, through their MCP client | OAuth 2.1 (the MCP authorization spec) through one client registration that all MCP clients share. An agent that runs unattended can use the same registration, if the authorization server issues it a token without a login page. Each endpoint accepts only tokens for its own knowledge base. `reader` gets the reading tools, `editor` also `write` and `delete` |
| knowledge-base-api | A service or a person, with a bearer token | Trusts tokens from the issuers it is configured with, one per client: the UI's, the MCP server's own, and one for people calling it by hand. `READER` reads, `EDITOR` writes, `ADMIN` reindexes |

The MCP server never passes the caller's token on. It calls the API with its own
`client_credentials` token (a client of its own, editor in every knowledge base it serves),
and on a write it names the person in the `On-Behalf-Of` header, so the commit says who it was for.

## Where it runs

The apps run wherever they are deployed; hosts, knowledge bases, clients and groups are that
deployment's configuration. For the homelab they are in the
[homelab repository](https://github.com/radoslavirha/homelab), in `docs/architecture.md` and
`docs/identity.md`.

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
