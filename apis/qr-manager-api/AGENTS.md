# Instructions

What the API does: [README.md](./README.md). How to run it, and how slugs are allocated:
[DEVELOPMENT.md](./DEVELOPMENT.md).

- **A printed QR code cannot be changed.** Its URL is the public domain and the slug, without `/r`, and it has to work for
  as long as the print exists. Only DNS and the proxy may change behind it.
- The redirect is `GET /r/:slug` because a catch-all at the root would swallow `/health`. The proxy in front of a
  deployment adds the `/r`.
- A malformed slug is `400`, from `@Pattern(SLUG_PATTERN)` before the handler runs. An unknown or inactive one is `404`.
- Patterns, retry counts and image bounds come from `src/constants.ts`, in code and in tests. Never repeat their values.
- `src/cli.ts` imports only what the command needs ([why](https://github.com/radoslavirha/toolkit-hub/blob/main/tsed/migrations/README.md)).
  `cli.spec.ts` enforces it.
- Repositories return `null`, not `undefined`, for a missing document. A service converts it where its callers expect
  `undefined`.
- Zod is only for the configuration schema. REST models use the decorators of `@tsed/schema`.
