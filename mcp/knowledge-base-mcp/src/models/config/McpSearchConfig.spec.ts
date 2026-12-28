import { describe, expect, it } from 'vitest';
import { DEFAULT_SEARCH_CONFIG, McpSearchConfigSchema } from './McpSearchConfig.js';

describe('McpSearchConfigSchema', () => {
    it('defaults every setting: 8 hits, at most 50 (the API\'s cap), the knowledge base\'s first model, vector only', () => {
        expect(McpSearchConfigSchema.parse({})).toEqual({ defaultLimit: 8, maxLimit: 50, weights: { vector: 1, fullText: 0 } });
        expect(DEFAULT_SEARCH_CONFIG).toEqual({ defaultLimit: 8, maxLimit: 50, weights: { vector: 1, fullText: 0 } });
    });

    it('defaults the weight a partial `weights` leaves out', () => {
        expect(McpSearchConfigSchema.parse({ weights: { fullText: 0.5 } }).weights).toEqual({ vector: 1, fullText: 0.5 });
    });

    it('accepts a full block', () => {
        const search = { defaultLimit: 10, maxLimit: 50, model: 'qwen3-embedding:0.6b', weights: { vector: 1, fullText: 0.3 } };

        expect(McpSearchConfigSchema.parse(search)).toEqual(search);
    });

    it('accepts a default limit equal to the max', () => {
        expect(McpSearchConfigSchema.safeParse({ defaultLimit: 20, maxLimit: 20 }).success).toBe(true);
    });

    it('refuses a default limit above the max, naming `defaultLimit`', () => {
        const result = McpSearchConfigSchema.safeParse({ defaultLimit: 30, maxLimit: 20 });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]).toMatchObject({ path: ['defaultLimit'], message: 'defaultLimit must not exceed maxLimit.' });
    });

    it.each([
        ['maxLimit above the API\'s cap of 50', { maxLimit: 51 }],
        ['maxLimit below 1', { maxLimit: 0 }],
        ['a fractional defaultLimit', { defaultLimit: 2.5 }],
        ['an empty model', { model: '' }],
        ['a negative weight', { weights: { vector: -1 } }],
        ['a weight above 10', { weights: { fullText: 11 } }]
    ])('refuses %s', (_, search) => {
        expect(McpSearchConfigSchema.safeParse(search).success).toBe(false);
    });

    it('has no reserved places unless configured', () => {
        expect(McpSearchConfigSchema.parse({})).not.toHaveProperty('reserved');
    });

    it.each([
        ['one pair', { filter: 'area:notes', limit: 1 }],
        ['several pairs, a repeated key among them', { filter: 'area:notes,area:specs,state:current', limit: 10 }],
        ['what the API accepts too: spaces, an empty part, a value with a colon', { filter: ' area : notes ,, link:https://example.test/a', limit: 4 }]
    ])('accepts reserved places with %s', (_, reserved) => {
        expect(McpSearchConfigSchema.parse({ reserved }).reserved).toEqual(reserved);
    });

    it.each(['', ' , ', 'notes', 'area:', 'area: ,state:current', ':notes', 'my area:notes', 'area:notes,specs'])('refuses reserved places with the malformed filter %j', (filter) => {
        const result = McpSearchConfigSchema.safeParse({ reserved: { filter, limit: 4 } });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]).toMatchObject({ path: ['reserved', 'filter'], message: 'Expected `key:value` pairs separated by commas, at least one.' });
    });

    it.each([
        ['no filter', { limit: 4 }, 'filter'],
        ['no limit', { filter: 'area:notes' }, 'limit'],
        ['a limit of 0', { filter: 'area:notes', limit: 0 }, 'limit'],
        ['a limit of 11, whose search would exceed the API\'s cap', { filter: 'area:notes', limit: 11 }, 'limit'],
        ['a fractional limit', { filter: 'area:notes', limit: 2.5 }, 'limit']
    ])('refuses reserved places with %s', (_, reserved, key) => {
        const result = McpSearchConfigSchema.safeParse({ reserved });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0].path).toEqual(['reserved', key]);
    });

    it('refuses both weights at 0, since such a search finds nothing', () => {
        const result = McpSearchConfigSchema.safeParse({ weights: { vector: 0, fullText: 0 } });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]).toMatchObject({ path: ['weights'], message: 'At least one weight must be above 0: with both at 0 a search finds nothing.' });
    });
});
