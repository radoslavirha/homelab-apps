---
type: component
component: "@radoslavirha/tsed-auth"
description: "Guards the routes of a Ts.ED API with @radoslavirha/auth: decorators for authentication and roles, the caller for controllers and services, log lines for refusals, and helpers for integration tests."
tags: [auth, tsed, openapi, testing]
---

# @radoslavirha/tsed-auth

Guards the routes of a Ts.ED API. [`@radoslavirha/auth`](../auth) decides about a credential, and its README has the
configuration, the reasons of a refusal and the metric. This package reads the request, answers it, logs the refusal and
makes the caller injectable.

## 🚀 Quick Reference for AI Agents

**1. Provide the service.** Ts.ED cannot resolve a plain configuration object, so an app without this override stops at
start with "Given token is undefined":

```ts
import { AuthenticationService } from '@radoslavirha/tsed-auth';

@Injectable({ token: AuthenticationService, scope: ProviderScope.SINGLETON })
export class AuthProvider extends AuthenticationService {
    public constructor(configService: ConfigService) {
        super(configService.config.auth);
    }
}
```

**2. Declare the configuration** with `AuthConfigSchemaFactory` and the app's own `AuthMethod` enum, as the
[README of `@radoslavirha/auth`](../auth/README.md#-quick-reference-for-ai-agents) shows. A method without configuration
then stops the app at boot. Import the factory from `@radoslavirha/auth`: an import of this package registers
`AuthenticationService`, and every spec that reads the configuration would need the override.

**3. Guard the controller:**

```ts
@Controller('/orders')
@Authenticate(AuthMethod.Idp)
@RequireRoles('orders.reader')          // the floor for every route here
export class OrdersController {
    @Get('/')
    public list(@CurrentPrincipal() principal: Principal | undefined) { … }

    @Delete('/:id')
    @RequireRoles('orders.admin')       // reader AND admin
    public remove() { … }

    @Get('/status')
    @Anonymous()                        // open
    public status() { … }
}
```

**4. Declare the security scheme** once, in the app's Swagger configuration: `security: [SwaggerSecurityScheme.BEARER_JWT]`
of `@radoslavirha/tsed-swagger`. The decorators only refer to it by name.

The app installs `@radoslavirha/tsed-logger`: the package logs through the app's `Logger`.

## Authentication

- **`@Authenticate` goes on the class, not on methods.** A route added later is then protected from its first line.
  `@Anonymous()` is the visible exception, next to the route it opens.
- **On every controller class, also on one that extends another.** The one on the parent covers the routes that are
  inherited, not those the subclass adds.
- **Several methods mean "any of these",** tried in the order given: `@Authenticate(AuthMethod.Idp, AuthMethod.Device)`.
- **On a method it replaces the one of the class.** A route that admits one method more names them all.
- **An `@Anonymous()` route has no caller,** also when a valid token was sent: the guard does not look at it.

## Roles

- **"Or" within one `@RequireRoles`, "and" between them.** So the one on a method can only narrow what its class allows.
- **It needs `@Authenticate`** on the route or its class. Without one there is no caller to check, and the route answers
  `500`.
- **`@RequireRoles()` without a role** admits everybody who signed in.
- **Exact strings, no hierarchy.** Whether an admin may also read is decided by whoever issues the roles: the token lists
  each role its holder effectively has. For levels of the app's own, mapped to roles in its configuration, use
  [`RoleMapping`](../auth/README.md#levels-in-code-roles-in-configuration).
- **403 for a user who has the role?** Look at the scopes of the client first. Many identity providers put roles into the
  token only for a scope the client has to ask for.

## What a refused caller sees, and what the log says

| Answer | When | Log line |
| --- | --- | --- |
| 401 with `WWW-Authenticate` | No credential, or one that is not accepted | `AUTH_REFUSED` at `info`, with `methods`, `reason`, `detail` |
| 503 | The credential could not be checked, for example because the key set did not answer | `AUTH_REFUSED` at `warn` |
| 403 | A good credential without a required role | `AUTH_FORBIDDEN` at `info`, with `subject`, `requiredRoles` |

- **The caller learns nothing beyond that.** The reason would tell an attacker what to fix next, and the name of the role
  how permissions are built. Do not pass either as the inner exception: Ts.ED appends its message to the answer.
- **The challenge is `Bearer`,** with `error="invalid_token"` when a token was sent. A verifier of another kind brings its
  own, and the header has those of all methods the route admits.
- **403 and not 401 for a missing role:** signing in again cannot help, and a UI would loop.

At start the app logs `AUTH_CONFIG`: the issuers it trusts, with their audiences and where the keys come from. When a token
is refused, compare this line with the claims of the token first. Both have to match exactly.

## The caller in a service

A service that decides by the caller injects `PrincipalService`. A controller that only hands the principal on would add a
parameter to every layer in between.

```ts
@Service()
export class OrderAccessService {
    public constructor(private readonly principals: PrincipalService) {}

    public mayCancel(): boolean {
        return this.principals.require().roles.includes('orders.admin');
    }
}
```

`require()` throws 401 without a caller, `current()` returns `undefined`: outside a request, and on an `@Anonymous()`
route.

**Work that a request starts and does not await still has its caller,** and so has every timer set in it, long after the
answer is sent. Start such work outside the request's context:

```ts
import { getAsyncStore } from '@tsed/di';

getAsyncStore().exit(() => {
    void this.start(request);
});
```

## OpenAPI

The decorators write the `security` requirement and the answers 401, 403 and 503 into the document, in plain OpenAPI 3.
`@Anonymous()` writes an empty `security`, because leaving it out would inherit the default of the document.

## Integration tests

`TestAgentAuthenticator.bearerJwt` signs a token and sends it with every request of an agent:

```ts
import { TestAgentAuthenticator } from '@radoslavirha/tsed-auth/testing';

let anonymous: SuperTest.Agent;
let api: SuperTest.Agent;

beforeEach(async () => {
    anonymous = SuperTest.agent(PlatformTest.callback());
    api = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()), { claims: { roles: ['orders.reader'] } });
});
```

- **`SuperTest.agent(app)`, not `SuperTest(app)`:** only the first one keeps headers.
- **An agent each** for callers that differ, because the helper changes the agent it gets.
- The token has the defaults of `TestTokenMinter`. An app whose `config/test.json` has a row with the same issuer,
  audience and secret needs no arguments.
- For a token of your own: `agent.set('Authorization', 'Bearer …')`.
- `/testing` has the helpers of [`@radoslavirha/auth/testing`](../auth/README.md#tests) too, and registers no provider. The
  main entry registers `AuthenticationService`, which a unit test without the app's configuration cannot build.
