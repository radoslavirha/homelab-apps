---
description: "Source conventions for the Ts.ED APIs and MCP servers: layers and who calls whom, models and DTOs, (de)serialization in endpoints and repositories, controllers, auth decorators. Use when writing or reviewing any TypeScript under apis/**/src or mcp/**/src."
applyTo: "{apis,mcp}/**/src/**/*.ts"
---

# Ts.ED conventions

A path-scoped rule loads with the first matching file that is read or written, so in a new member it arrives after the
first file: read this one, `typescript.instructions.md` and `tsed-testing.instructions.md` before writing it.

## Layers

A request goes controller → handler → service → repository or endpoint. Mappers stand beside the services.

| Folder | Holds | Rules |
| --- | --- | --- |
| `controllers/` | HTTP routes, one controller per resource | Checks the input and delegates to a handler |
| `handlers/` | One use case each | Orchestrates services and mappers. Builds no DTO and calls no endpoint or repository: a service does that |
| `services/` | Reusable logic without state, `ConfigService`, facades over storage | Leaves building models to a mapper |
| `mappers/` | DTO ↔ model, always both directions | Extends `MappingUtils` from `@radoslavirha/utils`. Never uses a service or an endpoint |
| `endpoints/<group>/` | Calls to one external API (`<Name>Endpoint.ts`), with `dto/` | DTOs in, DTOs out. Not an HTTP controller |
| `storage/<group>/` | One backend and entity (`qr-mongo/`, `<Name>Repository.ts`), with `dto/` | DTOs in, DTOs out |
| `providers/` | Hands a toolkit service its config (`LoggerProvider`, `HealthProvider`, `AuthProvider`) | Subclasses the service and declares its token again. Without it `AuthenticationService` cannot be resolved, and `HealthCheckService` runs on its defaults and ignores the config |
| `otel/` | `instrument.ts` and `telemetry.ts`, the names of all spans, tracers, jobs and attributes | No such name as a literal elsewhere |

- Each of these classes has `@Scope(ProviderScope.SINGLETON)` where possible. Controllers are `@Controller`,
  handlers `@Injectable`, services `@Service`. Dependencies come through the constructor.
- `controllers/`, `handlers/`, `services/`, `mappers/` and `models/` export everything from their `index.ts`.
- A service that decides by the caller injects `PrincipalService` and calls `require()`, or `current()` where there may be
  no caller. `@CurrentPrincipal()` is for a controller that uses the principal itself, never to pass it down.

## Models

- Every property has its `@tsed/schema` decorators: `@Property(String)`, `@Required`, `@Description`, `@Example`. Every
  model class has `@AdditionalProperties(false)`.
- A property that is always there has `@Required()`, also when it can be `null`: `@Required()` with `@Nullable(String)`.
  A model that can be `null` takes `@NullableOf(Child)` from `@radoslavirha/tsed-common`: with `@Nullable(Child)` OpenAPI
  says that anything matches.
- A DTO needs no `@Description`; use JSDoc.
- Request and response models are named `{Resource}{HTTP method}{Request|Response}`: `DevicePostResponse`.
- **Build a model with `CommonUtils` from `@radoslavirha/utils`,** never with a bare object literal: `buildModelStrict` when
  every field is set, `buildModelPartial` for a patch, `buildModelCore` only inside shared helpers that build models.
- Groups for `@Groups()` are constants in `src/ModelGroups.ts` and belong on controller methods and models. When a child
  model uses `@Groups()`, the parent's property needs `@ForwardGroups()`.

## Endpoints and DTOs

An endpoint accepts and returns **DTOs only**, and a DTO is a decorated class mirroring the wire:

```ts
// endpoints/ollama/dto/OllamaEmbedRequestDTO.ts
@AdditionalProperties(false)
export class OllamaEmbedRequestDTO {
    @Property() public model: string;
    @CollectionOf(String) public input: string[];
    @Property() @Name('keep_alive') public keepAlive: string;   // wire name ≠ property name
}
```

Every response is deserialized and every request body serialized, with `Serializer` from
`@radoslavirha/tsed-common`:

```ts
public async embed(request: OllamaEmbedRequestDTO): Promise<OllamaEmbedResponseDTO> {
    const response = await this.client.post<object>(EMBED_PATH, Serializer.serialize(request, OllamaEmbedRequestDTO));

    return Serializer.deserialize(response, OllamaEmbedResponseDTO);
}
```

- **List responses**: `Serializer.deserializeArray(items, ItemDTO)`. An envelope (`{ instances: [...] }`)
  is a DTO class of its own, not an inline `{ instances: X[] }` type argument.
- **SDK clients too.** A typed SDK response (Octokit) is still the SDK's type, not ours:
  `Serializer.deserialize(data, GitHubBranchDTO)`.
- **Storage rows too.** A repository deserializes query rows into its `storage/<group>/dto/` classes;
  `@Name('external_id')` maps snake_case columns, so SQL needs no `AS "camelCase"` aliases.
- **The caller builds request DTOs** with `CommonUtils.buildModelStrict(RequestDTO, { … })`, never
  an object literal typed as the DTO.
- **No logic in an endpoint.** Filtering a listing, decoding base64, picking a field out of a
  response — the caller does it on the DTO. The endpoint is the wire boundary and nothing else.
- Binary responses (`responseType: 'binary'`, a `Buffer`) have no DTO; that is the one exception.

Why: a DTO class is the only place the wire format is written down. An object literal or an SDK type
passes the compiler while the payload drifts, and the first sign is an `undefined` far from the call.
Deserialization also drops fields the DTO does not declare, so an upstream that adds fields cannot
leak them into our responses or our database.

## Controllers

- One controller per resource, `@Docs(<version>)` for the group in Swagger. All controllers mount at `/`: no `v1/` folder and
  no version in a route. Versions are those of the package.
- **No catch-all with a single segment at the root:** `@Get('/:slug')` on `@Controller('/')` swallows `/health`.
- `@Authenticate` goes on the class. **Every `@Anonymous()` has its reason in a comment beside it.**
- **Every error a route raises itself is declared with its exception class**:
  `@Returns(NotFound.STATUS, NotFound)`, `@Returns(BadRequest.STATUS, BadRequest)`,
  `@Returns(Conflict.STATUS, Conflict)` from `@tsed/exceptions` — never a bare `@Returns(404)`, which
  documents a status without the body the API actually sends. `401`, `403` and `503` from the auth
  guard are declared by `@Authenticate` / `@RequireRoles` themselves; do not repeat them.
- **An error with data the client needs to go on** (the document as it is now, on a write conflict) is a subclass of the
  exception in `models/`, with `@Required() public data: <Model>`. The route declares the subclass:
  `@Returns(DocumentConflict.STATUS, DocumentConflict)`. `data` always reaches the client. `errors` is only for a list of
  related errors, such as the findings of a validation, never for data the client looks up by name.
- **A success response is described by its model**, `@Description` on the response class — not by
  `.Description('…')` chained on `@Returns`. `@Returns(202, ReindexPostResponse)` is the whole line.
- A status with no body (`204`, `302`) stays `@Returns(204)`.
- A response that is not JSON names its content type.
- **No controller inheritance.** Do not put routes on a base controller class and extend it. Ts.ED
  serves an inherited route from the *base* class's store, so a class-level `@Authenticate` /
  `@RequireRoles` on the subclass is not seen (the guard answers 500) and the base's routes leak
  auth into every sibling subclass. Declare routes on the class that is mounted; share logic through
  handlers and services.
