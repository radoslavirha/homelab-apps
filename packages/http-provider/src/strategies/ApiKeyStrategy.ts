import { readFile } from 'node:fs/promises';
import { StringUtils } from '@radoslavirha/utils';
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
        const value = key.source === 'value' ? key.value : await this.readKeyFile(key.path);
        return { value };
    }

    public invalidate(): void {}

    private async readKeyFile(path: string): Promise<string> {
        const value = (await readFile(path, 'utf-8')).trim();
        if (!StringUtils.isNotEmpty(value)) {
            throw new Error(`API key file "${path}" is empty`);
        }
        return value;
    }
}
