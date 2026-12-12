import { readFile } from 'node:fs/promises';
import type { ApiKeyAuth } from '../schemas/auth.schema.js';
import type { IAuthStrategy } from './IAuthStrategy.js';

/**
 * A static key, from the configuration or from a file. The file is read on
 * every request, as the Kubernetes service account token is, so there is
 * nothing to invalidate.
 */
export class ApiKeyStrategy implements IAuthStrategy {
    public constructor(private readonly config: ApiKeyAuth) {}

    public async getCredentials(): Promise<Record<string, string>> {
        const { key } = this.config;
        const value = key.source === 'value' ? key.value : (await readFile(key.path, 'utf-8')).trim();
        return { value };
    }

    public invalidate(): void {}
}
