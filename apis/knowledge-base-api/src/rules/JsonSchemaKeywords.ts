import { ArrayUtils, BooleanUtils, CommonUtils, ObjectUtils, StringUtils } from '@radoslavirha/utils';
import type { JsonSchema } from './KnowledgeBaseRules.js';

/** The JSON Schema types a type-specific keyword belongs to. */
const KEYWORD_TYPES: Readonly<Record<string, readonly string[]>> = {
    properties: ['object'],
    required: ['object'],
    additionalProperties: ['object'],
    patternProperties: ['object'],
    propertyNames: ['object'],
    minProperties: ['object'],
    maxProperties: ['object'],
    items: ['array'],
    prefixItems: ['array'],
    additionalItems: ['array'],
    minItems: ['array'],
    maxItems: ['array'],
    uniqueItems: ['array'],
    contains: ['array'],
    minContains: ['array'],
    maxContains: ['array'],
    minLength: ['string'],
    maxLength: ['string'],
    pattern: ['string'],
    format: ['string'],
    minimum: ['number', 'integer'],
    maximum: ['number', 'integer'],
    exclusiveMinimum: ['number', 'integer'],
    exclusiveMaximum: ['number', 'integer'],
    multipleOf: ['number', 'integer']
};

/** Keywords Zod's converter applies whatever the `type`. */
const GENERAL_KEYWORDS = new Set(['type', 'enum', 'const', 'anyOf', 'oneOf', 'allOf', 'not', '$ref', '$defs', 'definitions']);

/** Keywords that only describe: nothing to validate, so nothing to lose. */
const ANNOTATIONS = new Set([
    '$schema', '$id', '$anchor', '$comment', '$vocabulary', 'title', 'description', 'default', 'examples', 'deprecated',
    'readOnly', 'writeOnly', 'contentEncoding', 'contentMediaType', 'contentSchema'
]);

/** `format` values Zod's converter checks; any other it skips without a word. */
const FORMATS = new Set(['email', 'uri', 'uuid', 'date-time', 'date', 'time', 'duration', 'hostname', 'ipv4', 'ipv6']);

/** The JSON Schema types Zod's converter knows. */
const TYPES = new Set(['string', 'number', 'integer', 'boolean', 'null', 'object', 'array']);

/** Keywords whose value is one subschema. */
const SCHEMA_KEYWORDS = ['additionalProperties', 'additionalItems', 'contains', 'propertyNames', 'not'];

/** Keywords whose value is a list of subschemas. */
const SCHEMA_LIST_KEYWORDS = ['anyOf', 'oneOf', 'allOf', 'prefixItems'];

/** Keywords whose value maps names to subschemas. */
const SCHEMA_MAP_KEYWORDS = ['properties', 'patternProperties', '$defs', 'definitions'];

/**
 * What in a KB's JSON Schema `z.fromJSONSchema()` (Zod 4.6) would not enforce. The converter throws
 * on some keywords (`if`/`then`/`else`, `not`, `dependentRequired`, `unevaluated*`, an external
 * `$ref`), and that is caught where it converts. Others it drops without a word, and those are what
 * this finds, so a rule a KB wrote is never ignored silently:
 *
 * - an unknown keyword, a typo (`requird`) included; `x-` keys are allowed as extensions;
 * - `$dynamicRef`, `$dynamicAnchor`, `$recursiveRef`, `nullable` (read only for OpenAPI 3.0);
 * - a type-specific keyword without that `type` (`properties` without `type: object`, `minLength`
 *   without `type: string`), or beside `enum` / `const`, which the converter reads alone;
 * - keywords beside `$ref`, which the converter reads alone;
 * - a `format` it does not check (`uri-reference`, custom formats).
 *
 * One more it drops, a `required` name without a property schema, is fixed rather than reported
 * ({@link withRequiredProperties}): such schemas are ordinary JSON Schema.
 */
export class JsonSchemaKeywords {
    /** Each problem as `<where in the schema>: <what>`; empty when Zod enforces all of it. */
    public static problems(schema: JsonSchema): string[] {
        const problems: string[] = [];

        JsonSchemaKeywords.walk(schema, '#', problems);

        return problems;
    }

    /**
     * A copy of `schema` the converter reads as JSON Schema means it: Zod builds an object from its
     * `properties` alone, so a `required` name without a property schema (`{ "required": ["type"] }`)
     * would not be required at all. Each such name gets `{}` (any value) under `properties`.
     */
    public static withRequiredProperties(schema: JsonSchema): JsonSchema {
        if (BooleanUtils.isBoolean(schema)) {
            return schema;
        }

        const copy = ObjectUtils.cloneDeep(schema);

        JsonSchemaKeywords.addRequired(copy);

        return copy;
    }

    private static walk(schema: JsonSchema, where: string, problems: string[]): void {
        if (BooleanUtils.isBoolean(schema)) {
            return;
        }

        if (!ObjectUtils.isPlainObject(schema)) {
            problems.push(`${where}: not a schema (an object or a boolean).`);

            return;
        }

        const keys = Object.keys(schema);
        const types = JsonSchemaKeywords.types(schema.type, where, problems);
        const literal = CommonUtils.notUndefined(schema.enum) || CommonUtils.notUndefined(schema.const);

        for (const key of keys) {
            if (key.startsWith('x-') || ANNOTATIONS.has(key) || GENERAL_KEYWORDS.has(key)) {
                continue;
            }

            const owners = KEYWORD_TYPES[key];

            if (CommonUtils.isUndefined(owners)) {
                problems.push(`${where}: ${key} is not a keyword Zod's converter enforces.`);
                continue;
            }

            if (literal) {
                problems.push(`${where}: ${key} beside enum or const is ignored; the converter reads enum / const alone.`);
                continue;
            }

            if (!owners.some((owner) => types.includes(owner))) {
                problems.push(`${where}: ${key} has no effect without type ${owners.join(' or ')}.`);
            }
        }

        if (CommonUtils.notUndefined(schema.$ref)) {
            const siblings = keys.filter((key) => key !== '$ref' && !ANNOTATIONS.has(key) && !key.startsWith('x-'));

            if (!CommonUtils.isEmpty(siblings)) {
                problems.push(`${where}: ${siblings.join(', ')} beside $ref is ignored; the converter reads $ref alone.`);
            }
        }

        if (CommonUtils.notUndefined(schema.format) && (!StringUtils.isString(schema.format) || !FORMATS.has(schema.format))) {
            problems.push(`${where}: format ${String(schema.format)} is not checked; supported: ${[...FORMATS].join(', ')}.`);
        }

        JsonSchemaKeywords.children(schema, where, (child, at) => JsonSchemaKeywords.walk(child, at, problems));
    }

    /** The declared types; an unknown one is a problem (the converter would throw on it anyway). */
    private static types(type: unknown, where: string, problems: string[]): string[] {
        if (CommonUtils.isUndefined(type)) {
            return [];
        }

        const types = ArrayUtils.isArray(type) ? type : [type];
        const known: string[] = [];

        for (const entry of types) {
            if (StringUtils.isString(entry) && TYPES.has(entry)) {
                known.push(entry);
            } else {
                problems.push(`${where}: type ${String(entry)} is not a JSON Schema type.`);
            }
        }

        return known;
    }

    /** Calls `visit` with each direct subschema of `schema` and where it is. */
    private static children(schema: Record<string, unknown>, where: string, visit: (child: JsonSchema, where: string) => void): void {
        for (const key of SCHEMA_KEYWORDS) {
            if (CommonUtils.notUndefined(schema[key]) && !(key === 'not' && JsonSchemaKeywords.isEmptySchema(schema[key]))) {
                visit(schema[key] as JsonSchema, `${where}/${key}`);
            }
        }

        for (const key of SCHEMA_LIST_KEYWORDS) {
            if (ArrayUtils.isArray(schema[key])) {
                schema[key].forEach((child: unknown, index: number) => visit(child as JsonSchema, `${where}/${key}/${index}`));
            }
        }

        for (const key of SCHEMA_MAP_KEYWORDS) {
            const map = schema[key];

            if (ObjectUtils.isPlainObject(map)) {
                for (const [name, child] of Object.entries(map)) {
                    visit(child as JsonSchema, `${where}/${key}/${name}`);
                }
            }
        }

        // `items` is one schema, or (draft-7) a list of them.
        if (ArrayUtils.isArray(schema.items)) {
            schema.items.forEach((child: unknown, index: number) => visit(child as JsonSchema, `${where}/items/${index}`));
        } else if (CommonUtils.notUndefined(schema.items)) {
            visit(schema.items as JsonSchema, `${where}/items`);
        }
    }

    /** Adds `{}` under `properties` for each `required` name without one, in `schema` and below. */
    private static addRequired(schema: JsonSchema): void {
        if (!ObjectUtils.isPlainObject(schema)) {
            return;
        }

        if (ArrayUtils.isArray(schema.required)) {
            const properties = (ObjectUtils.isPlainObject(schema.properties) ? schema.properties : {}) as Record<string, unknown>;

            for (const name of schema.required) {
                if (StringUtils.isString(name) && !Object.hasOwn(properties, name)) {
                    properties[name] = {};
                }
            }

            schema.properties = properties;
        }

        JsonSchemaKeywords.children(schema, '#', (child) => JsonSchemaKeywords.addRequired(child));
    }

    /** `{}`: the one `not` the converter takes (as "never"). */
    private static isEmptySchema(schema: unknown): boolean {
        return ObjectUtils.isPlainObject(schema) && CommonUtils.isEmpty(Object.keys(schema));
    }
}
