/**
 * Entry point for the knowledge-base-ui-config-validator image.
 *
 * Bundled by esbuild (`pnpm run build:validator`) into a standalone script with
 * zod inlined, then run as an initContainer by the homelab `app` chart:
 *
 *     node /app/validate-config.js /config/config.json
 *
 * The path comes from argv because templates.<name>.file is configurable per
 * app — never hardcode a filename here.
 */
import { runConfigValidatorCli } from '@radoslavirha/react-runtime/validator';
import { RuntimeConfigSchema } from './RuntimeConfig.js';

await runConfigValidatorCli(RuntimeConfigSchema, process.argv[2], 'knowledge-base-ui');
