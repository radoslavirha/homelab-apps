# Instructions

What the UI is for and how sign-in works: [README.md](./README.md). How to run it, and why its configuration and base path
are read at start: [DEVELOPMENT.md](./DEVELOPMENT.md).

- **This is the reference UI:** a new one copies its layout, runtime configuration, nginx files and Dockerfile stages
  (`adding-a-workspace-member` skill). A change to one of those is a change to the pattern.
- **One image serves `/` and any sub-path without a rebuild.** So Vite builds with `base: './'`, nginx writes `<base href>`
  from `NGINX_BASE_PATH`, and the router takes `basePath` from `config.json`. An absolute path in the code breaks it.
- `config.json` is served with `Cache-Control: no-store`, so that a changed ConfigMap reaches the browser.
- Pages have no specs of their own: `App.spec.tsx` runs them through the whole router with a mocked `fetch`.
