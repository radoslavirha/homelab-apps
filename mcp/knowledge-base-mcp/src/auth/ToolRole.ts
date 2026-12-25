import type { Type } from '@tsed/core';
import { getInterceptorOptions } from '@tsed/di';
import type { ResolvedTool } from '@tsed/platform-mcp';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';

/** The level a tool needs, as its `@RequireRole` declared it. */
export class ToolRole {
    /**
     * The level a tool's `@RequireRole` declares, read from the same interceptor metadata the
     * per-call check runs on, so a tool's level is written once. `undefined` for a tool that declares
     * none, or that is no class method: such a tool is held by nobody.
     */
    public static of(tool: ResolvedTool): KnowledgeBaseRole | undefined {
        if (!('token' in tool)) {
            return undefined;
        }

        // Only reads the method's metadata store, which an abstract class has as well.
        const level = getInterceptorOptions<unknown>(tool.token as Type<unknown>, tool.propertyKey);

        return Object.values<unknown>(KnowledgeBaseRole).includes(level) ? level as KnowledgeBaseRole : undefined;
    }
}
