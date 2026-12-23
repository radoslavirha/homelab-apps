import { KeySchema, LocalApiKeyVerifierSchema, type RoleList, RoleMapping, UnauthenticatedVerifierSchema } from '@radoslavirha/auth';
import { CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import z from 'zod';
import { McpAuthType } from './McpAuthType.enum.js';
import { KnowledgeBaseRole } from './KnowledgeBaseRole.enum.js';

/**
 * What a client asks Authentik for. `profile` is load-bearing: without it Authentik issues `aud`
 * as the bare client id, and the audience check refuses every token. `roles` carries the role.
 */
export const DEFAULT_SCOPES = ['openid', 'profile', 'email', 'roles'];

const REQUIRED_SCOPES = ['profile', 'roles'];

/** The IdP roles of each `KnowledgeBaseRole`, every level required: a tool may ask for any of them. */
const ROLE_DESCRIPTIONS: Record<KnowledgeBaseRole, string> = {
    [KnowledgeBaseRole.Reader]: 'IdP role, or list of roles, that grants the `READER` level: the `search`, `read` and `conventions` tools.',
    [KnowledgeBaseRole.Editor]: 'IdP role, or list of roles, that grants the `EDITOR` level: the `write` and `delete` tools.'
};

const RolesSchema = RoleMapping.schema(Object.values(KnowledgeBaseRole), ROLE_DESCRIPTIONS);

/**
 * The roles an `unauthenticated` endpoint grants, by level: at least one. A level left out is a
 * level nobody on the endpoint has — leave out `EDITOR` for a read-only endpoint.
 */
const GrantedRolesSchema = RolesSchema.partial()
    .refine((roles) => ObjectUtils.values(roles).some(CommonUtils.notUndefined), 'Grant at least one level: an endpoint that grants none refuses every tool.');

/**
 * The roles an `unauthenticated` endpoint grants when its config names none: every level, under
 * fixed placeholder names. Nothing checks them against an IdP; they only have to differ per level.
 */
export const DEFAULT_UNAUTHENTICATED_ROLES: Record<KnowledgeBaseRole, RoleList> = {
    [KnowledgeBaseRole.Reader]: ['knowledge-base-mcp.reader'],
    [KnowledgeBaseRole.Editor]: ['knowledge-base-mcp.editor']
};

/**
 * An OAuth resource server (the MCP authorization spec), with Authentik as the authorization
 * server. `type` may be left out: a config written before there was a choice is this type.
 */
export const McpServerOAuthConfigSchema = z.object({
    type: z.literal(McpAuthType.OAuth).default(McpAuthType.OAuth).describe('`oauth`, the default.'),
    issuer: z.url().describe('The authorization server clients log in at: the Authentik issuer of the one client this endpoint accepts. For people the shared client registration\'s, e.g. `https://auth.irha.cz/application/o/knowledge-base-mcp-clients/`; for unattended agents their machine client\'s own. Advertised in the Protected Resource Metadata, and the only `iss` a token may carry — compared exactly, trailing slash included.'),
    audience: z.string().min(1).describe('The `aud` a token must carry: the endpoint\'s Authentik application for this environment, e.g. `knowledge-base-mcp-development-server1-production`.'),
    key: KeySchema.describe('Where the signing keys come from: the issuer\'s JWKS (`source: jwks`), or an inline key in tests.'),
    roles: RolesSchema.describe('The endpoint\'s IdP roles for each level, one string or a list, e.g. `{ READER: knowledge-base-development.reader, EDITOR: [knowledge-base-development.editor, knowledge-base-api.editor] }`. A token holding none of them is refused with 403; each tool then requires its own level.'),
    scopes: z.array(z.string().min(1)).default(DEFAULT_SCOPES)
        .refine((scopes) => REQUIRED_SCOPES.every((scope) => scopes.includes(scope)), {
            message: `must include ${REQUIRED_SCOPES.join(' and ')}: without profile the token's aud is the bare client id, without roles it carries no role`
        })
        .describe('Scopes advertised in the metadata and in the 401 challenge, which is what a client asks Authentik for.')
});

/**
 * No sign-in: every request is one configured principal holding every role `roles` lists, through
 * `@radoslavirha/auth`'s `unauthenticated` verifier — its subject fields and pattern are reused
 * from there. For trusted networks only: anyone who can reach the endpoint is that principal.
 */
export const McpServerUnauthenticatedConfigSchema = UnauthenticatedVerifierSchema
    .pick({ defaultSubject: true, subjectHeader: true, subjectKind: true })
    .extend({
        type: z.literal(McpAuthType.Unauthenticated).describe('`unauthenticated`: no sign-in. Trusted networks only.'),
        roles: GrantedRolesSchema.default(DEFAULT_UNAUTHENTICATED_ROLES).describe('The role each level maps to, as with `oauth`; every request holds all of them, so tools keep their per-level checks. Optional: absent grants every level. Leave out `EDITOR` for a read-only endpoint.')
    });

/**
 * A static key per user, through `@radoslavirha/auth`'s `local-api-key` verifier, whose `users` shape is
 * reused from there. A workaround for a deployment with no IdP: `oauth` is the intended setup.
 * No authorization server, so no Protected Resource Metadata and no OAuth challenge.
 */
export const McpServerLocalApiKeyConfigSchema = LocalApiKeyVerifierSchema
    .pick({ users: true })
    .extend({
        type: z.literal(McpAuthType.LocalApiKey).describe('`local-api-key`: `Authorization: Bearer <key>` against `users`. A workaround for when there is no IdP.'),
        roles: RolesSchema.describe('The endpoint\'s roles for each level, one string or a list, as with `oauth`. A user holding none of them is refused with 403; each tool then requires its own level.')
    });

/**
 * How one endpoint admits its callers, chosen by `type`. Required on every endpoint: there is no
 * default that admits everyone, and `unauthenticated` is only ever an explicit choice.
 */
export const McpServerAuthConfigSchema = z.discriminatedUnion('type', [McpServerOAuthConfigSchema, McpServerUnauthenticatedConfigSchema, McpServerLocalApiKeyConfigSchema]);

export type McpServerOAuthConfig = z.infer<typeof McpServerOAuthConfigSchema>;
export type McpServerUnauthenticatedConfig = z.infer<typeof McpServerUnauthenticatedConfigSchema>;
export type McpServerLocalApiKeyConfig = z.infer<typeof McpServerLocalApiKeyConfigSchema>;
export type McpServerAuthConfig = z.infer<typeof McpServerAuthConfigSchema>;
