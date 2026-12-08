# Instructions

- API end-user documentation lives in [README.md](./README.md). Keep it up to date when adding or changing endpoints, config keys, or protocols — the `updating-docs` skill owns its format. Swagger UI is mounted at `/`.
- Technical architecture reference lives in [DEVELOPMENT.md](./DEVELOPMENT.md).

## Source layout beyond the root conventions

- `controllers/RedirectController.ts` — `GET /r/:slug` → 302. `controllers/QrCodeController.ts` — the `/qr-codes` admin CRUD + image.
- `handlers/qr-codes/` — one handler per `QrCodeController` action.
- `mappers/MongoQrCodeMapper.ts` (DTO ↔ domain) and `mappers/QrCodeResponseMapper.ts` (domain → public response, adds `qrURL` and `imageURL`).
- `services/QrCodeService.ts` orchestrates repository + mapper + slug allocation; `ShortIdService` generates slugs; `QrImageService` wraps the `qrcode` library (PNG / SVG).
- `cli.ts` — command entry point (`migrate up`), run by a Job. `commands/` holds the command providers. `cli.ts` hands parsing, exit codes and teardown to `MigrationCommandRunner` from `@radoslavirha/tsed-migrations`, and imports only `providers/CommandLoggerProvider.js` (a logger from `config.logger` alone), `services/ConfigService.js`, `services/MongooseSettingsFactory.js` and `commands/`, never `Server.ts`, `index.ts`, controllers, `providers/index.ts`, `providers/LoggerProvider.ts` or `providers/AuthProvider.ts` (`cli.spec.ts` enforces it). Never `providers/MigrationsProvider.ts` either: `injector().load()` runs its `$onInit`, which in `VERIFY` mode refuses to start while a migration is pending. The command and the boot step share `services/MongoMigrationsService.ts`.
- `migrations/mongo/` — migration files, frozen history: raw driver and literals only, no app code, `@tsed/*` or `mongoose` (lint override in `eslint.config.mjs`).
- `src/constants.ts` — regex sources, retry counts, image bounds. Single source of truth shared by validators, services and tests; never inline these values.

## Slugs

- 4 characters, lowercase alphanumeric (`[a-z0-9]`), generated with `nanoid` `customAlphabet`.
- Stored in a unique-indexed `slug` field (Mongo `_id` is the standard ObjectId).
- Insert is retried on `E11000` duplicate-key against the `slug` index up to 5 attempts before throwing `Conflict`.

## Routing

- `GET /r/:slug` → 302 to `target_url`. `@Pattern(SLUG_PATTERN)` rejects a malformed slug with 400 before the handler runs; an unknown or inactive slug returns 404. The `/r` segment keeps the catch-all off the root (see root AGENTS.md § Health checks); Traefik's `addPrefix` in `homelab` restores the short printed URL.
- `GET /qr-codes`, `POST /qr-codes`, `GET/PUT/DELETE /qr-codes/:id`, `GET /qr-codes/:id/image` — admin REST surface, fully documented in Swagger.
- Stable QR URLs come from the public domain and the 4-char slug, with no `/r` in the printed path. The path is constant for the lifetime of the printed QR; only DNS / proxy routing changes if the cluster moves.

## Coding rules

- Never use `any` type.
- Repositories return `null` (not `undefined`) for missing single-document results. Services convert to `undefined` where callers expect it.
- Use **constructor injection** for services that need to be stubbed in unit tests. `@Inject` property decorators are fine for thin singletons that don't need mocking.
- Zod is used **only** for server config validation. REST schemas use Ts.ED decorators (`@Property`, `@Required`, `@Enum`, `@Pattern`, `@Minimum`, `@Maximum`, ...).
