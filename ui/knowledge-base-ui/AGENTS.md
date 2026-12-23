# Instructions

- End-user documentation lives in [README.md](./README.md).

## What it does

Web UI for the knowledge bases `knowledge-base-api` serves, starting with the graph of links between their documents. Read-only.

## What differs from the root conventions

- `src/api/` — `KnowledgeBaseApiClient` (`GET /knowledge-bases`, `GET /documents`, `GET /documents/facets`, `GET /documents/graph`), its `useKnowledgeBaseApiClient` hook, and the wire shapes under `dto/`.
- `src/model/` — the UI's own `GraphModel`, built from the DTOs by `src/mappers/GraphModelMapper.ts`. Pages and components use the model, never a DTO.
- `src/graph/` — `GraphRenderer`, the interface the page draws through, and `ForceGraphRenderer`, its one implementation: `react-force-graph-2d` in a React root of its own, drawn like OpenKnowledge's graph (`GraphPainter`, `GraphTheme`, `LabelPlacer`). Only `ForceGraphView` imports `react-force-graph-2d`.
- `src/services/` — logic without React: `GraphFilter`, `ExternalUrl` (labels of external nodes, and which URLs may be opened), `OpenKnowledgeLinks` and `LocalFolderStore` (local clone folders in `localStorage`).
- Local dev proxies `/api` to `knowledge-base-api` on `localhost:4003`, whose auth has to match `public/config.json`.
- `deploy.json` names production only: the knowledge bases exist there alone.
- Any change to auth wiring must be verified with the `verifying-auth-in-browser` skill.
