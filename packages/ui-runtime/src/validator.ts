/**
 * Node-side entry point, for the check of the config file before the app starts.
 *
 * Kept out of the main entry so browser bundles never see `node:fs`, and so
 * consumers of the browser entry do not need Node type definitions.
 */
export { validateConfigFile } from './config/validateConfigFile.js';
export { runConfigValidatorCli } from './config/cli.js';

export type { ValidateConfigFileResult } from './config/validateConfigFile.js';
