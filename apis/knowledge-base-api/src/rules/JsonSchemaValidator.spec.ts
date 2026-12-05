import { describe, expect, it } from 'vitest';
import { JsonSchemaValidator } from './JsonSchemaValidator.js';

describe('JsonSchemaValidator', () => {
    it('lists every issue with its dot-separated path, the missing or extra key included', () => {
        const validator = JsonSchemaValidator.compile({
            type: 'object',
            required: ['type'],
            additionalProperties: false,
            properties: {
                type: { type: 'string' },
                status: { enum: ['draft', 'stable'] },
                created: { type: 'string', format: 'date' },
                tags: { type: 'array', items: { type: 'string' } }
            }
        });

        expect(validator.issues({ status: 'draft', created: '2026-12-05', tags: ['a'], type: 'note' })).toEqual([]);
        expect(validator.issues({ status: 'gone', created: '2026-13-45', tags: [1], extra: true })).toEqual([
            { path: 'type', message: expect.stringContaining('required') },
            { path: 'extra', message: expect.any(String) },
            { path: 'status', message: expect.any(String) },
            { path: 'created', message: expect.stringContaining('date') },
            { path: 'tags.0', message: expect.any(String) }
        ]);
    });

    it('enforces a required key that has no property schema, and conditionals', () => {
        const validator = JsonSchemaValidator.compile({
            type: 'object',
            required: ['type'],
            if: { required: ['type'], properties: { type: { const: 'spec' } } },
            then: { required: ['status'] }
        });

        expect(validator.issues({})).toEqual([{ path: 'type', message: expect.any(String) }]);
        expect(validator.issues({ type: 'spec' })).toEqual([
            { path: 'status', message: expect.any(String) },
            { path: '', message: 'must match "then" schema' }
        ]);
        expect(validator.issues({ type: 'note' })).toEqual([]);
    });

    it('refuses what strict mode would otherwise skip: a typo, a keyword without its type, an unknown format', () => {
        expect(() => JsonSchemaValidator.compile({ type: 'object', requird: ['a'] })).toThrow(/unknown keyword: "requird"/);
        expect(() => JsonSchemaValidator.compile({ properties: { a: { minLength: 1 } } })).toThrow(/missing type/);
        expect(() => JsonSchemaValidator.compile({ type: 'string', format: 'colour' })).toThrow(/unknown format "colour"/);
    });

    it('reads draft-07 when $schema names it, and 2020-12 otherwise', () => {
        const draft07 = JsonSchemaValidator.compile({
            $schema: 'http://json-schema.org/draft-07/schema#',
            type: 'object',
            definitions: { Tag: { type: 'string' } },
            properties: { tag: { $ref: '#/definitions/Tag' } }
        });

        expect(draft07.issues({ tag: 1 })).toEqual([{ path: 'tag', message: expect.any(String) }]);
        expect(JsonSchemaValidator.compile(true).issues({ any: 'thing' })).toEqual([]);
        expect(JsonSchemaValidator.compile(false).issues({})).toHaveLength(1);
    });
});
