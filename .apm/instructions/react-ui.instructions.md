---
description: "Source conventions for the React UIs: API calls only in typed clients, pages orchestrate, components only present, runtime configuration. Use when writing or reviewing any TypeScript under ui/**/src."
applyTo: "ui/**/src/**/*.{ts,tsx}"
---

# React UI conventions

- **API calls live only in the typed clients in `src/api/`.** No `fetch` in a page or a component.
- **Pages (`src/pages/`) orchestrate:** they are the routes, call the clients and hold the state.
- **Components (`src/components/`) only present:** data and callbacks come in as props.
- `src/App.tsx` holds the routes. `src/main.tsx` awaits `loadConfig()` before it mounts the app.

## Runtime configuration

- The Zod schema in `src/runtime/RuntimeConfig.ts` is the only definition of `config.json`. The app checks the file with
  it at start, and `validate-config.ts` packs the same schema into the `<ui>-config-validator` image.
- `public/config.json` is for development only, is not in git and never reaches `dist/` (`copyPublicDir: false`). It is a
  copy of `public/config.example.json`, which holds every key a developer has to set. A deployment mounts its own file.
- The browser can read `config.json`, so it never holds a credential.
