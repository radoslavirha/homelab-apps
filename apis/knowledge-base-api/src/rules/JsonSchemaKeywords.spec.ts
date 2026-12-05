import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { JsonSchemaKeywords } from './JsonSchemaKeywords.js';

describe('JsonSchemaKeywords', () => {
    it('finds nothing in a schema Zod enforces in full', () => {
        const schema = {
            $schema: 'https://json-schema.org/draft/2020-12/schema',
            title: 'Note',
            type: 'object',
            required: ['type', 'status'],
            additionalProperties: true,
            $defs: { Tag: { type: 'string', minLength: 1, pattern: '^[a-z-]+$' } },
            properties: {
                type: { const: 'Note' },
                status: { enum: ['draft', 'stable', 'deprecated'], description: 'Lifecycle.' },
                created: { type: 'string', format: 'date' },
                tags: { type: ['array', 'string'], items: { $ref: '#/$defs/Tag' }, minItems: 1 },
                weight: { type: 'integer', minimum: 0 },
                owner: { anyOf: [{ type: 'string' }, { type: 'null' }] },
                'x-example-depends-on': { type: 'array' }
            },
            'x-example-note': 'an extension key'
        };

        expect(JsonSchemaKeywords.problems(schema)).toEqual([]);
        expect(JsonSchemaKeywords.problems(true)).toEqual([]);
    });

    it('reports keywords the converter would drop without a word', () => {
        expect(JsonSchemaKeywords.problems({
            type: 'object',
            requird: ['type'],
            properties: {
                title: { minLength: 3 },
                when: { type: 'string', format: 'uri-reference' },
                kind: { enum: ['a', 'b'], maxLength: 1 },
                ref: { $ref: '#/$defs/X', required: ['a'] },
                maybe: { type: 'string', nullable: true },
                list: { type: 'array', items: { type: 'object', $dynamicRef: '#node' } }
            }
        })).toEqual([
            '#: requird is not a keyword Zod\'s converter enforces.',
            '#/properties/title: minLength has no effect without type string.',
            '#/properties/when: format uri-reference is not checked; supported: email, uri, uuid, date-time, date, time, duration, hostname, ipv4, ipv6.',
            '#/properties/kind: maxLength beside enum or const is ignored; the converter reads enum / const alone.',
            '#/properties/ref: required has no effect without type object.',
            '#/properties/ref: required beside $ref is ignored; the converter reads $ref alone.',
            '#/properties/maybe: nullable is not a keyword Zod\'s converter enforces.',
            '#/properties/list/items: $dynamicRef is not a keyword Zod\'s converter enforces.'
        ]);
    });

    it('reports keywords the converter throws on, with where they are', () => {
        expect(JsonSchemaKeywords.problems({
            type: 'object',
            if: { required: ['a'] },
            dependentRequired: { a: ['b'] },
            unevaluatedProperties: false
        })).toEqual([
            '#: if is not a keyword Zod\'s converter enforces.',
            '#: dependentRequired is not a keyword Zod\'s converter enforces.',
            '#: unevaluatedProperties is not a keyword Zod\'s converter enforces.'
        ]);
    });

    it('reports an unknown type and a subschema that is not a schema', () => {
        expect(JsonSchemaKeywords.problems({ type: 'object', properties: { a: { type: 'date' }, b: 3 }, anyOf: [true, 'x'] })).toEqual([
            '#/anyOf/1: not a schema (an object or a boolean).',
            '#/properties/a: type date is not a JSON Schema type.',
            '#/properties/b: not a schema (an object or a boolean).'
        ]);
    });

    it('walks tuple items, and lets { not: {} } pass as the converter takes it', () => {
        expect(JsonSchemaKeywords.problems({ type: 'array', items: [{ type: 'string' }, { minimum: 1 }], not: {} })).toEqual([
            '#/items/1: minimum has no effect without type number or integer.'
        ]);
    });

    it('gives each required name without a property schema one, at every level, leaving the input as it was', () => {
        const schema = {
            type: 'object',
            required: ['type', 'title'],
            properties: { title: { type: 'string' } },
            $defs: { Source: { type: 'object', required: ['url'] } }
        };
        const completed = JsonSchemaKeywords.withRequiredProperties(schema);
        const validator = z.fromJSONSchema(completed, { registry: z.registry() });

        expect(completed).toEqual({
            type: 'object',
            required: ['type', 'title'],
            properties: { title: { type: 'string' }, type: {} },
            $defs: { Source: { type: 'object', required: ['url'], properties: { url: {} } } }
        });
        expect(schema.properties).toEqual({ title: { type: 'string' } });
        expect(validator.safeParse({ title: 'A' }).success).toBe(false);
        expect(validator.safeParse({ title: 'A', type: 'Note' }).success).toBe(true);
        expect(JsonSchemaKeywords.withRequiredProperties(false)).toBe(false);
    });

    // Keeps the table honest: what it calls enforced, the converter does enforce.
    it('agrees with z.fromJSONSchema on a schema it passes', () => {
        const schema: Record<string, unknown> = { type: 'object', required: ['status'], properties: { status: { enum: ['draft', 'stable'] }, created: { type: 'string', format: 'date' } } };
        const validator = z.fromJSONSchema(schema, { registry: z.registry() });

        expect(JsonSchemaKeywords.problems(schema)).toEqual([]);
        expect(validator.safeParse({ status: 'draft', created: '2026-12-05', extra: 1 }).success).toBe(true);
        expect(validator.safeParse({ status: 'gone', created: '2026-13-45' }).success).toBe(false);
    });
});
