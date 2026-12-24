import { z } from 'zod';
import { httpUrl } from '@radoslavirha/ui-runtime';

/**
 * The `auth` block of a UI's runtime config.json.
 *
 * REQUIRED, not optional — decided 2026-09-05. An app whose config lacks it
 * must fail at deploy time in the validating initContainer, not silently render
 * without a login button. See the auth design doc.
 *
 * Running without login is allowed only when the config says so:
 * `{ "type": "unauthenticated" }`, named after the API's verifier of the same
 * name. Otherwise the block is OIDC, with `type` left out or `"oidc"`.
 *
 * Nothing here is secret: a public client has no secret to hide, which is why
 * these keys are safe in a file nginx serves to the browser.
 *
 * `httpUrl` comes from ui-runtime rather than being redefined here. It already
 * exists for exactly this hazard — plain `z.url()` accepts `"localhost:4002"`,
 * parsing it as protocol `localhost:` — and `apiBaseURL` in the same config file
 * is already validated by it. A second, laxer spelling in this package would
 * mean one config file checked by two different rules.
 */
const OidcAuthConfigSchema = z.object({
    /** Optional, so a config written before the union existed still parses. */
    type: z.literal('oidc').optional()
        .describe('Sign-in through an OIDC identity provider. The default.'),
    issuer: httpUrl().refine(value => value.endsWith('/'), {
        message: 'issuer must keep its trailing slash'
    }).describe('Issuer of this application at the identity provider, with its trailing slash: the token\'s `iss` is compared with exactly this value.'),
    /**
     * Empty-substitution guard, the same hazard `httpUrl` catches for
     * apiBaseURL. These values are rendered per deployment from `.vars.cluster`
     * and `.app.namespace`. The renderer (ESO) fails on a missing variable, but
     * not on an empty one — so `vars.cluster: ""` yields the well-formed and
     * completely wrong `qr-manager--sandbox`, which reaches the IdP as an
     * unknown client. `min(1)` alone would wave it through.
     */
    clientId: z
        .string()
        .min(1)
        .refine(value => !value.includes('--'), {
            message: 'clientId has an empty segment — a template variable rendered empty'
        })
        .describe('Client id of this application, a public client. A value with `--` is refused: it means a template variable was empty.'),
    /** Asserted rather than defaulted, because both omissions fail silently. */
    scope: z
        .string()
        .refine(value => value.split(' ').includes('roles'), { message: 'scope must include `roles`' })
        .refine(value => value.split(' ').includes('profile'), { message: 'scope must include `profile`' })
        .describe('Scopes to request, separated by spaces. `roles` and `profile` are required: without `roles` the API denies everything, without `profile` the token\'s `aud` is a bare string instead of a list.'),
    redirectUri: httpUrl()
        .describe('Absolute URL of the callback route, `<app>/callback`. The identity provider compares it exactly.'),
    postLogoutRedirectUri: httpUrl()
        .describe('Absolute URL the browser returns to after signing out.')
});

const UnauthenticatedAuthConfigSchema = z.object({
    type: z.literal('unauthenticated')
        .describe('No sign-in and no token, for an API that runs its verifier of the same name.')
});

/** Discriminated, so a broken OIDC block reports the field at fault. */
export const AuthConfigSchema = z.discriminatedUnion('type', [OidcAuthConfigSchema, UnauthenticatedAuthConfigSchema])
    .describe('How users sign in. Required, so an app without sign-in cannot be deployed by leaving the block out.');

export type OidcAuthConfig = z.infer<typeof OidcAuthConfigSchema>;
export type AuthConfig = z.infer<typeof AuthConfigSchema>;
