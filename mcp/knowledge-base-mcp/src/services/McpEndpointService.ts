import type { IncomingMessage } from 'node:http';
import type { AuthInfo } from '@modelcontextprotocol/server';
import { RoleMapping, type Principal } from '@radoslavirha/auth';
import { CommonUtils } from '@radoslavirha/utils';
import { getContext, Injectable, ProviderScope, Scope } from '@tsed/di';
import { Forbidden, InternalServerError } from '@tsed/exceptions';
import type { PlatformContext } from '@tsed/platform-http';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { DEFAULT_SEARCH_CONFIG, type McpSearchConfig } from '../models/config/McpSearchConfig.js';
import type { McpServerConfig } from '../models/config/McpServerConfig.js';
import { ConfigService } from './ConfigService.js';

/**
 * The MCP endpoint a tool call came in on, and who made it.
 *
 * An endpoint is its knowledge base: `/development` serves `development` and nothing else, as configured
 * in `mcpServers[].kb`. A caller never names one. platform-mcp registers tool names globally,
 * so every endpoint shares the same tool instances; a tool asks this service, which matches the
 * path of the request being handled against the mounted endpoints.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class McpEndpointService {
    public constructor(private readonly configService: ConfigService) {}

    /** The `kb` of the endpoint handling this request. */
    public knowledgeBase(): string {
        return this.current().endpoint.kb;
    }

    /** How the endpoint handling this request searches: its `search` block, or the defaults when it has none. */
    public searchConfig(): McpSearchConfig {
        const { search } = this.current().endpoint;

        return CommonUtils.isUndefined(search) ? DEFAULT_SEARCH_CONFIG : search;
    }

    /**
     * Refuses the call unless the caller holds one of this endpoint's roles for `level` — exact
     * strings, no hierarchy, as in the APIs: Authentik gives an editor the reader role too.
     * `McpTokenVerifier` has already turned away a caller holding none of the endpoint's roles;
     * this is the per-tool floor on top. A level an `unauthenticated` endpoint does not map is
     * held by nobody. The refusal names no role.
     */
    public requireRole(level: KnowledgeBaseRole): void {
        if (!this.holdsRole(level)) {
            throw new Forbidden('Insufficient permissions.');
        }
    }

    /**
     * Whether the caller holds this endpoint's role for `level`, by the same rule as
     * {@link requireRole}: `tools/list` asks it to show a caller only the tools it may call.
     * `false` for a request no one has authenticated yet.
     */
    public holdsRole(level: KnowledgeBaseRole): boolean {
        const { endpoint, ctx } = this.current();
        const principal = McpEndpointService.principalOf(ctx);

        return CommonUtils.notNil(principal) && new RoleMapping(endpoint.auth.roles).holds(principal, level);
    }

    /**
     * The `kb` of every endpoint whose READER role the caller holds, this one included: the knowledge
     * bases the caller may read. Empty for a request no one has authenticated yet.
     */
    public readableKnowledgeBases(): string[] {
        const principal = McpEndpointService.principalOf(this.current().ctx);

        if (CommonUtils.isNil(principal)) {
            return [];
        }

        return this.configService.config.mcpServers
            .filter((server) => new RoleMapping(server.auth.roles).holds(principal, KnowledgeBaseRole.Reader))
            .map((server) => server.kb);
    }

    /**
     * The username of the person making this call, from their verified token — never from tool
     * input: a write names them to the API as the person it is for. Authentik issues `sub` as the
     * username.
     */
    public username(): string {
        const principal = McpEndpointService.principalOf(this.current().ctx);

        if (CommonUtils.isUndefined(principal)) {
            throw new Forbidden('Insufficient permissions.');
        }

        return principal.subject;
    }

    /** The caller the endpoint's auth check admitted, as platform-mcp parks it on the request. */
    private static principalOf(ctx: PlatformContext): Principal | undefined {
        return (ctx.getReq() as IncomingMessage & { auth?: AuthInfo }).auth?.extra?.principal as Principal | undefined;
    }

    /**
     * Outside a request, or on a path no endpoint is mounted at, there is no endpoint: that is a
     * bug, refused rather than guessed.
     */
    private current(): { endpoint: McpServerConfig; ctx: PlatformContext } {
        const ctx = getContext<PlatformContext>();

        if (CommonUtils.isUndefined(ctx)) {
            throw new InternalServerError('No MCP request is being handled.');
        }

        const path = McpEndpointService.pathOf(ctx.request.url);
        const endpoint = this.configService.config.mcpServers.find((entry) => entry.path.toLowerCase() === path.toLowerCase());

        if (CommonUtils.isUndefined(endpoint)) {
            throw new InternalServerError(`No MCP endpoint is mounted at ${path}.`);
        }

        return { endpoint, ctx };
    }

    /** A request URL's path, without the query and without a trailing slash Express would also route. Compared case-insensitively, as Express routes. */
    private static pathOf(url: string): string {
        const path = url.split('?')[0];

        return path.length > 1 ? path.replace(/\/+$/, '') : path;
    }
}
