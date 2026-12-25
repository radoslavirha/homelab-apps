import { Intercept } from '@tsed/di';
import type { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { RoleInterceptor } from './RoleInterceptor.js';

/**
 * The least role a tool needs, as a level each endpoint maps to its own Authentik role. Goes on
 * every tool method — a spec fails for a tool without it. `tools/list` shows a caller only the
 * tools whose level it holds (`RoleFilteredMcpModule`), so through MCP a caller below it finds no
 * such tool; `RoleInterceptor` still refuses the call ("Insufficient permissions.") should the
 * tool ever be reached. Reading tools take `Reader`, writing tools `Editor`.
 */
export const RequireRole = (level: KnowledgeBaseRole): MethodDecorator => Intercept(RoleInterceptor, level);
