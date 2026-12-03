import type { ResolvedTool } from '@tsed/platform-mcp';
import { describe, expect, it } from 'vitest';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { CreateNoteTool } from '../tools/CreateNoteTool.js';
import { SearchTool } from '../tools/SearchTool.js';
import { UnleveledTool } from '../test/UnleveledTool.js';
import { ToolRole } from './ToolRole.js';

const classTool = (token: ResolvedTool['handler'], propertyKey: string): ResolvedTool => ({ name: propertyKey, handler: () => undefined, token, propertyKey });

describe('ToolRole.of', () => {
    it('reads the level a tool method\'s @RequireRole declares', () => {
        expect(ToolRole.of(classTool(SearchTool, 'search'))).toBe(KnowledgeBaseRole.Reader);
        expect(ToolRole.of(classTool(CreateNoteTool, 'createNote'))).toBe(KnowledgeBaseRole.Editor);
    });

    it('is undefined for a method without one, or with options that are no level', () => {
        expect(ToolRole.of(classTool(UnleveledTool, 'bare'))).toBeUndefined();
        expect(ToolRole.of(classTool(UnleveledTool, 'odd'))).toBeUndefined();
    });

    it('is undefined for a tool that is no class method', () => {
        expect(ToolRole.of({ name: 'fn', handler: () => undefined })).toBeUndefined();
    });
});
