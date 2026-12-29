---
type: component
component: "@radoslavirha/auth"
description: "Authentication without a framework: named auth methods from configuration, a JWT verifier with inline and remote keys, a decision with its reason, levels mapped to roles, and helpers for tests."
tags: [auth, config, jwt, observability, testing]
---

# @radoslavirha/auth

Decides whether a caller is who they say they are, and turns every kind of credential into one `Principal`. It knows no
framework: a transport hands over a way to read headers and gets a decision back, so every outcome is testable without a
server.

A Ts.ED API uses [`@radoslavirha/tsed-auth`](../tsed-auth), which guards the routes with this package. Use this one
directly for the configuration schema, for levels, and where no Ts.ED route is involved.

## 🚀 Quick Reference for AI Agents

**1. Name the callers** the app admits, in an enum of its own:

```ts
export enum AuthMethod { Idp = 'IDP' }
```

**2. Declare the configuration** with these names. Each becomes a required key, and an unknown one is refused:

```ts
import { AuthConfigSchemaFactory } from '@radoslavirha/auth';

export const ConfigSchema = BaseConfig.extend({
    auth: AuthConfigSchemaFactory.create(Object.values(AuthMethod))
});
```

```jsonc
"auth": {
    "IDP": {
        "type": "bearer-jwt",
        "trustedIssuers": [{
            "name": "idp",
            "issuer": "https://idp.example.com/application/o/orders/",
            "audience": "orders-api",
            "key": { "source": "jwks", "algorithms": ["RS256"], "uri": "https://idp.example.com/application/o/orders/jwks/" }
        }]
    }
}
```

Every key is described in the schema, and from there in the `CONFIGURATION.md` of each app.

**3. Authenticate.** Behind `@radoslavirha/tsed-auth` the guard does this. Elsewhere:

```ts
import { Authenticator, HeaderCredentialSource } from '@radoslavirha/auth';

const authenticator = new Authenticator(config.auth);
const decision = await authenticator.authenticate(new HeaderCredentialSource({ authorization }), [AuthMethod.Idp]);

if (!decision.allowed) {
    // decision.status is 401 or 503, decision.challenges the values for WWW-Authenticate.
    // decision.reason and decision.detail are for the log, never for the caller.
}
```

A decision that admits a caller by token also has `claims`, the verified payload, for an app that needs more than
`Principal` has. They are not on the `Principal`, because that one goes into logs.

## Methods and names

- **A name says who, a type says how.** `IDP` names a set of callers, `bearer-jwt` how their credentials are checked. Two
  entries of one type are ordinary: a route that admits people then does not also admit the tokens of a cluster, although
  both are JWTs.
- **The names belong to the app.** A shared package cannot know which callers a deployment admits.
- **Another issuer is another row in `trustedIssuers`,** not another method. A second method is for a route that must
  refuse an issuer another route admits.
- **`iss` and `aud` tell environments apart.** Role names are the same in all of them, so a token of another environment is
  refused by its issuer or its audience, never by its roles.
- **A cluster is an issuer like any other.** Its key set needs a token to read, which is `key.auth: serviceAccountToken`.

## A configuration that cannot work stops the app at boot

A method without a verifier, an entry without an issuer, an algorithm nobody knows, a public key that does not fit its
algorithm, a key set address that is not `http` or `https`: all of these would answer 401 or 503 to everybody while the app
looks healthy. The schema refuses them and names the key.

There is no switch that turns auth off and no mode that only observes. With one, a key forgotten in a values file would
leave an app up, healthy and open.

**Local development is an issuer row too,** with an inline key:

```jsonc
"key": { "source": "value", "algorithm": "HS256", "value": "local-dev-secret" }
```

The code that runs on a laptop is then the code that runs in production, refusals included. A row left behind is of use
only to somebody who has the secret.

## How a token is verified

- **The accepted algorithms come from the configuration,** never from the header of the token. Trusting the header is the
  classic JWT failure: `alg: none`, or a public RSA key taken for an HMAC secret.
- **A key that cannot be found and a key set that cannot be reached are two outcomes.** The first is the token's fault and
  reports `invalid`, the second is ours and reports `indeterminate`. A key source tells them apart by throwing
  `UnresolvableKeyError` for the first.
- **Several matching keys are tried.** While an issuer rotates its keys, a token without `kid` fits the old one and the new
  one. The signature decides.
- **A key set request has three limits.** `timeoutMs`, because a request that hangs uses up connections and takes down
  routes without auth. `cacheTtlSeconds` keeps the issuer out of every request. `refreshCooldownMs` keeps tokens with an
  unknown `kid` from causing a request each.
- **The ServiceAccount token is read again for every key set request.** The kubelet rewrites the file during the token's
  lifetime, so one read at start works for about an hour.

## Reasons

`VerificationReason` has the outcomes. Its strings are label values of the metric, log vocabulary and the source of the
HTTP status at once, so they are a contract: changing one breaks dashboards.

**`indeterminate` answers 503, every other refusal 401.** The others say something about the credential, this one about us:
the credential may be good. A 401 would blame it, and a client does not try again after one.

With several methods, the refusal carries the most telling reason and not the last one, so that an outage of the key set is
not hidden behind the missing credential of the next method.

## Metric

| Counter | Label | Meaning |
| --- | --- | --- |
| `auth.verifications` | `auth.outcome` | One per request, also on a route with several methods. The value is the reason the caller is answered with |

The issuer is a label only when it is a configured one. Otherwise anybody could create label values by sending tokens with
an invented `iss`.

The app installs `@opentelemetry/api`. Without a running SDK nothing is recorded.

## Levels in code, roles in configuration

`Principal.roles` holds what the issuer wrote. Code that compares it with literal strings is tied to the names of one
issuer. An app can declare its own levels instead and map them in its configuration:

```ts
import { RoleMapping } from '@radoslavirha/auth';

export enum OrdersRole { Reader = 'READER', Editor = 'EDITOR' }

const RolesSchema = RoleMapping.schema(Object.values(OrdersRole));
// { "READER": "orders.reader", "EDITOR": ["orders.editor", "orders.admin"] }

new RoleMapping(config.roles).holds(principal, OrdersRole.Editor);
```

There is no hierarchy: a level is held through the roles listed under it and nothing else. Whether an editor may also read
is decided by the mapping, or by an issuer that puts the lower roles into the token as well.

## Tests

```ts
import { VerificationReason } from '@radoslavirha/auth';
import { FakeTokenVerifier, TestTokenMinter } from '@radoslavirha/auth/testing';

// Signed with HS256 and TEST_SECRET: a full round trip without a key pair or a network.
const token = await TestTokenMinter.mint({ claims: { roles: ['orders.admin'] } });
const expired = await TestTokenMinter.mint({ expiresIn: '-5m' });

// An outcome that a real verifier hardly ever produces.
const verifier = new FakeTokenVerifier(FakeTokenVerifier.failure(VerificationReason.Indeterminate, 'JWKS timeout'));
```

The defaults of `TestTokenMinter` are an issuer, an audience and a secret that an app copies into one inline-key row of
its `config/test.json`.
