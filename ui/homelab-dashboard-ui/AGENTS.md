# Instructions

What the UI shows, and its server-side environment: [README.md](./README.md). It follows the pattern of
`ui/qr-manager-ui`; the differences:

- **`config.json` is public: never add a credential, host or API key to it.** What only the server may know is an
  environment variable of nginx (`UNIFI_HOST`, `SECRET_UNIFI_API_KEY`), sent upstream with `proxy_set_header`.
- One page without routes: there is no `src/api/` and no `src/pages/`. The typed client is `src/lib/unifi.ts`.
- `serverPattern` has no default on purpose: the domain suffix is a fact of the deployment, and leaving it out must fail
  the check of the configuration.
- `nginx -T` prints the rendered config with the API key. Never paste its output into an issue, a pull request or a log.
- It is deployed as a single application, without a sandbox.
