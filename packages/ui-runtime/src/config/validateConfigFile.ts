import { readFile } from 'node:fs/promises';
import { prettifyError } from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

/**
 * Outcome of validating a config file. A discriminated result rather than a
 * throw, so the CLI owns all process/console concerns and this stays testable.
 */
export type ValidateConfigFileResult =
    | { readonly ok: true }
    | { readonly ok: false; readonly reason: 'unreadable' | 'not-json' | 'invalid'; readonly message: string };

/**
 * Validates a JSON file against a schema. Node-side half of the shared
 * validator — this is what runs in the validating initContainer at pod start.
 *
 * The returned `message` never contains config *values*: it is either a fixed
 * text with the file path, or Zod's own output, which reports types and paths
 * only. That matters because a file may hold a key put there by mistake, and
 * this message goes to pod logs and on to Loki.
 */
export const validateConfigFile = async <T>(
    schema: ZodType<T>,
    path: string
): Promise<ValidateConfigFileResult> => {
    let contents: string;
    try {
        contents = await readFile(path, 'utf8');
    } catch {
        return {
            ok: false,
            reason: 'unreadable',
            message: `${path} could not be read. The chart mounts it from templates.<name>.`
        };
    }

    let raw: unknown;
    try {
        raw = JSON.parse(contents);
    } catch {
        return { ok: false, reason: 'not-json', message: `${path} is not valid JSON.` };
    }

    let result: ZodSafeParseResult<T>;
    try {
        result = schema.safeParse(raw);
    } catch {
        return {
            ok: false,
            reason: 'invalid',
            message: `${path} could not be checked: the schema threw an error instead of reporting an issue.`
        };
    }
    if (!result.success) {
        return { ok: false, reason: 'invalid', message: prettifyError(result.error) };
    }

    return { ok: true };
};
