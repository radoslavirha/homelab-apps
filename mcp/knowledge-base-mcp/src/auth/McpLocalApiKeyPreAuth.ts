import type { AuthInfo } from '@modelcontextprotocol/server';
import { Authenticator, HeaderCredentialSource, RoleMapping, VerifierType } from '@radoslavirha/auth';
import { CommonUtils } from '@radoslavirha/utils';
import { logger } from '@tsed/di';
import { Forbidden } from '@tsed/exceptions';
import type { PlatformContext } from '@tsed/platform-http';
import type { McpServerLocalApiKeyConfig } from '../models/config/McpServerAuthConfig.js';

/**
 * Checks a user's API key for one `local-api-key` endpoint, as platform-mcp's `auth.preAuth`. A workaround
 * for a deployment with no IdP.
 *
 * With no `issuer` beside it, platform-mcp serves no Protected Resource Metadata and sends no OAuth
 * challenge. `@radoslavirha/auth`'s `local-api-key` verifier decides, so keys are read and compared as in
 * the APIs; key files are read here, at boot.
 *
 * - no key, or one no user has: `undefined`, which platform-mcp answers with a plain `401`.
 * - a user holding none of the endpoint's roles: `403`, as `McpTokenVerifier` answers it.
 *
 * The key stops here: tools call knowledge-base-api with this server's own credential, naming the
 * user as `On-Behalf-Of`.
 */
export class McpLocalApiKeyPreAuth {
    readonly #authenticator: Authenticator;

    public constructor(
        private readonly method: string,
        private readonly auth: McpServerLocalApiKeyConfig
    ) {
        this.#authenticator = new Authenticator({ [method]: { type: VerifierType.LocalApiKey, users: auth.users } });
    }

    public async preAuth($ctx: PlatformContext): Promise<AuthInfo | undefined> {
        const source = new HeaderCredentialSource({ authorization: $ctx.request.headers.authorization });
        const decision = await this.#authenticator.authenticate(source, [this.method]);

        if (!decision.allowed) {
            logger().info({ event: 'MCP_AUTH_REFUSED', endpoint: this.method, reason: decision.reason, detail: decision.detail });

            return undefined;
        }

        const { principal } = decision;

        if (CommonUtils.isEmpty(new RoleMapping(this.auth.roles).levelsOf(principal))) {
            logger().info({ event: 'MCP_AUTH_FORBIDDEN', endpoint: this.method, subject: principal.subject });

            throw new Forbidden('Insufficient permissions.');
        }

        // No token, client or scopes are handed on: the SDK only needs the fields present.
        return { token: '', clientId: '', scopes: [], extra: { principal } };
    }
}
