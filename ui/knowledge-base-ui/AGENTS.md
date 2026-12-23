# Instructions

What the UI shows and which URLs it opens: [README.md](./README.md). It only reads.

- **Pages and components use the UI's own `GraphModel`, never a DTO.** `GraphModelMapper` builds it from the DTOs in
  `src/api/dto/`.
- **Only `ForceGraphView` imports `react-force-graph-2d`.** The page draws through the interface `GraphRenderer`, so that
  the library can be replaced.
- Logic without React is in `src/services/` and `src/graph/`, where it is tested alone.
- The auth of the local `knowledge-base-api` has to match `public/config.json`.
- `deploy.json` names production only: the knowledge bases exist there alone.
