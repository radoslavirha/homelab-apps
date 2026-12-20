# Instructions

- End-user documentation lives in [README.md](./README.md).

## What it does

Web UI for the knowledge bases `knowledge-base-api` serves, starting with the graph of links between their documents. Read-only.

## What differs from the root conventions

- `src/api/` — `KnowledgeBaseApiClient` (`GET /knowledge-bases`, `GET /documents/facets`, `GET /documents/graph`), its `useKnowledgeBaseApiClient` hook, and the wire shapes under `dto/`.
- `src/model/` — the UI's own `GraphModel`, built from the DTOs by `src/mappers/GraphModelMapper.ts`. Pages and components use the model, never a DTO.
- `src/graph/` — `GraphRenderer`, the interface the page draws through, and `ForceGraphRenderer`, its one implementation: `react-force-graph-2d` in a React root of its own, drawn like OpenKnowledge's graph (`GraphPainter`, `GraphTheme`, `LabelPlacer`). Only `ForceGraphView` imports `react-force-graph-2d`.
- `src/services/` — logic without React: `GraphFilter` (the show switches, and the facet picks as the API's `filter` parameters), `NodeFields` (a node's scalar `metadata`/`computed` fields for the panel and tooltip), `ExternalUrl` (labels of external nodes, and which URLs may be opened), `OpenKnowledgeLinks` and `LocalFolderStore` (local clone folders in `localStorage`).
- Mermaid fences in the preview: `MarkdownPre` hands them to `MermaidDiagram`, which draws through `MermaidRenderer`, the only importer of `mermaid` (a lazy `import()`, so it stays out of the main chunk). The renderer also holds the link rule for a drawn diagram: nothing in it may navigate the app. Recheck that rule in a browser on a mermaid major, since jsdom cannot draw.
- `auth` in `config.json` may be `{ "type": "unauthenticated" }`: no login and no token, so `useAuth().state` is `unauthenticated` and the app renders without identity controls. `public/config.json` uses it.
- Local dev proxies `/api` to `knowledge-base-api` on `localhost:4003`, which has to run with the unauthenticated verifier for the committed dev config.
- `deploy.json` is `{}`: released, deployed nowhere yet.
- Any change to auth wiring must be verified with the `verifying-auth-in-browser` skill.
