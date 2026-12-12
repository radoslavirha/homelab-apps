import { ObjectUtils, StringUtils } from '@radoslavirha/utils';
import { Ajv, type ErrorObject, type Options, type ValidateFunction } from 'ajv';
import { Ajv2020 } from 'ajv/dist/2020.js';
import formats from 'ajv-formats';

/** One way a value breaks a schema. */
export interface JsonSchemaIssue {
    /** Where in the value, dot-separated (`tags.0`); empty for the value as a whole. */
    readonly path: string;
    readonly message: string;
}

/** `$schema` values that select draft-07 (ajv's `Ajv`); any other, or none, is 2020-12. */
const DRAFT_07 = new Set(['http://json-schema.org/draft-07/schema#', 'http://json-schema.org/draft-07/schema', 'http://json-schema.org/draft-06/schema#']);

/**
 * Strict: a keyword ajv does not know (a typo), a type-specific keyword without its `type`, an
 * unknown `format` is a compile error rather than skipped. `required` naming a key without a
 * property schema stays valid JSON Schema (`strictRequired: false`); type lists stay allowed.
 */
const OPTIONS: Options = { strict: true, strictRequired: false, allowUnionTypes: true, allErrors: true };

// ajv-formats is CommonJS: under ESM its plugin is the module itself, typed as the namespace.
const addFormats = formats as unknown as typeof formats.default;

/**
 * A JSON Schema document — read from a file, not built from a model — compiled once with ajv and
 * applied to any number of values. Draft 2020-12 unless `$schema` names draft-07 (or -06).
 *
 * Self-contained on purpose (ajv, ajv-formats, `@radoslavirha/utils`), so it can move to
 * `@radoslavirha/tsed-common` beside `JSONSchemaValidator`, which validates against a Ts.ED model.
 */
export class JsonSchemaValidator {
    private constructor(private readonly validator: ValidateFunction) {}

    /**
     * Compiles `schema` in a fresh ajv instance, so two documents never share `$id`s. Throws an
     * `Error` saying what ajv refuses: a malformed schema, or anything strict mode would otherwise ignore.
     */
    public static compile(schema: Record<string, unknown> | boolean): JsonSchemaValidator {
        const ajv = JsonSchemaValidator.isDraft07(schema) ? new Ajv(OPTIONS) : new Ajv2020(OPTIONS);

        addFormats(ajv);

        return new JsonSchemaValidator(ajv.compile(schema));
    }

    /** Every way `value` breaks the schema; empty when it keeps it. */
    public issues(value: unknown): JsonSchemaIssue[] {
        if (this.validator(value)) {
            return [];
        }

        return (this.validator.errors ?? []).map((error) => ({ path: JsonSchemaValidator.path(error), message: error.message ?? error.keyword }));
    }

    private static isDraft07(schema: Record<string, unknown> | boolean): boolean {
        return ObjectUtils.isPlainObject(schema) && StringUtils.isString(schema.$schema) && DRAFT_07.has(schema.$schema);
    }

    /** The JSON pointer as dot-separated keys, ending at the missing or extra key ajv names. */
    private static path(error: ErrorObject): string {
        const keys = error.instancePath.split('/').slice(1).map((key) => key.replaceAll('~1', '/').replaceAll('~0', '~'));
        const named = (error.params as { missingProperty?: unknown; additionalProperty?: unknown });
        const key = named.missingProperty ?? named.additionalProperty;

        if (StringUtils.isString(key)) {
            keys.push(key);
        }

        return keys.join('.');
    }
}
