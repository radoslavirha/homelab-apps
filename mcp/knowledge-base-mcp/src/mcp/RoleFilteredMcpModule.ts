import { CommonUtils } from '@radoslavirha/utils';
import { inject, OverrideProvider } from '@tsed/di';
import type { PlatformContext } from '@tsed/platform-http';
import { PlatformMcpModule, type CreateMcpServerOpts, type ResolvedTool } from '@tsed/platform-mcp';
import { ToolRole } from '../auth/ToolRole.js';
import { McpEndpointService } from '../services/McpEndpointService.js';

/**
 * platform-mcp's module, with each request's MCP server given only the tools the caller may call,
 * so `tools/list` never offers a reader a writing tool, on both protocol paths.
 *
 * platform-mcp builds a new MCP server per request (stateless Streamable HTTP) from one tool list
 * resolved at boot, and has no hook to narrow it by caller. Its `dispatch` authenticates the
 * request, parks the caller on `req.auth`, and only then reads `settings.tools` to build the
 * server; this override hands it a `tools` that is filtered at that read, against the caller just
 * authenticated. Each tool's level is its own `@RequireRole` (`ToolRole.of`), checked by
 * `McpEndpointService.holdsRole` — the rule `RoleInterceptor` applies at `tools/call`, which stays
 * as the check for a caller that calls a tool it was not shown.
 *
 * Fails closed: a tool without a level, or a read of `tools` before any caller is on the request,
 * leaves the tool out.
 */
@OverrideProvider(PlatformMcpModule)
export class RoleFilteredMcpModule extends PlatformMcpModule {
    private readonly endpoint = inject(McpEndpointService);
    private readonly narrowed = new WeakSet<CreateMcpServerOpts>();

    protected override dispatch(settings: CreateMcpServerOpts, $ctx: PlatformContext): ReturnType<PlatformMcpModule['dispatch']> {
        this.narrow(settings);

        return super.dispatch(settings, $ctx);
    }

    protected override createModernHandler(settings: CreateMcpServerOpts): ReturnType<PlatformMcpModule['createModernHandler']> {
        this.narrow(settings);

        return super.createModernHandler(settings);
    }

    /**
     * Replaces the endpoint's `tools` with a getter that filters at each read, on the settings object
     * itself: platform-mcp looks up the MCP 2026-07-28 handler by that object's identity, so a copy
     * would send those requests down the legacy transport. Both the legacy and the 2026-07-28 path
     * build their server from `settings.tools` after the caller is on the request.
     */
    private narrow(settings: CreateMcpServerOpts): void {
        if (this.narrowed.has(settings)) {
            return;
        }

        const all = settings.tools;
        const allowed = (tool: ResolvedTool): boolean => {
            const level = ToolRole.of(tool);

            return CommonUtils.notNil(level) && this.endpoint.holdsRole(level);
        };

        Object.defineProperty(settings, 'tools', {
            configurable: true,
            enumerable: true,
            get: (): ResolvedTool[] => all.filter(allowed)
        });
        this.narrowed.add(settings);
    }
}
