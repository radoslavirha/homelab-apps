import type { ZodType } from 'zod';
import { validateConfigFile } from './validateConfigFile.js';

/**
 * Entry point for an app's config validator, a script that runs before the app
 * starts.
 *
 * The config path is an argument, never a hardcoded filename: where the file lies
 * is up to the deployment.
 *
 * Exits 1 on any failure, so that whatever runs the script can stop the start.
 */
export const runConfigValidatorCli = async <T>(
    schema: ZodType<T>,
    path: string | undefined,
    label = 'config-validator'
): Promise<never> => {
    if (path === undefined || path === '') {
        process.stderr.write(`[${label}] FATAL: no config path given. Usage: <validator> <path-to-config.json>\n`);
        return process.exit(1);
    }

    const result = await validateConfigFile(schema, path);

    if (!result.ok) {
        process.stderr.write(`[${label}] FATAL: ${result.message}\n`);
        process.exit(1);
    }

    process.stdout.write(`[${label}] ${path} is valid\n`);
    process.exit(0);
};
