import { posix } from 'node:path';
import { CommonUtils } from '@radoslavirha/utils';
import { parse } from 'yaml';
import { z } from 'zod';
import { KB_YAML_PATH } from '../../rules/KbYamlSchema.js';
import { KbYamlSettingsSchema } from '../../rules/KbYamlSettingsSchema.js';
import { OK_CONFIG_PATH, OkConfigSchema } from '../../rules/OkConfigSchema.js';
import { InvalidSettingsError } from '../InvalidSettingsError.js';
import type { SourceSettings } from '../SourceSettings.js';
import type { GitFileReader } from './GitFileReader.js';

/**
 * Reads the settings a repository declares at one commit: `kb.yaml`, and the content folder of
 * `.ok/config.yml` (`content.dir`).
 *
 * Not a DI provider: one per git knowledge base, owned by its `GitSourceAdapter`.
 */
export class GitSettingsReader {
    public constructor(private readonly files: Pick<GitFileReader, 'read'>) {}

    /**
     * Throws `InvalidSettingsError` for a value that cannot be used; a failed read of the source
     * propagates as itself.
     */
    public async read(revision: string, signal?: AbortSignal): Promise<SourceSettings> {
        const { mirror, links, impact, contentRoot: declared, ...settings } = await this.kbYaml(revision, signal);
        const contentDir = await this.contentDir(revision, signal);

        if (CommonUtils.notUndefined(declared) && CommonUtils.notUndefined(contentDir) && declared !== contentDir) {
            throw new InvalidSettingsError(`${KB_YAML_PATH} sets contentRoot to "${declared}", but ${OK_CONFIG_PATH} sets content.dir to "${contentDir}"; they must name the same folder.`);
        }

        return { ...settings, contentRoot: contentDir ?? declared, mirrorRoot: mirror?.root, linksExclude: links?.exclude, impactKeys: impact?.keys };
    }

    private async kbYaml(revision: string, signal?: AbortSignal): Promise<z.infer<typeof KbYamlSettingsSchema>> {
        const file = await this.files.read(KB_YAML_PATH, revision, signal);

        if (CommonUtils.isNull(file)) {
            return {};
        }

        try {
            return KbYamlSettingsSchema.parse(parse(file.content, { schema: 'core', uniqueKeys: true }) ?? {});
        } catch (error) {
            const message = error instanceof z.ZodError ? z.prettifyError(error).replaceAll('\n', ' ') : String(error);

            throw new InvalidSettingsError(`${KB_YAML_PATH}: ${message}`);
        }
    }

    /**
     * `content.dir` as a root, ending in `/`. A config that cannot be read declares none:
     * `KnowledgeBaseRulesService` reports what is wrong with it.
     */
    private async contentDir(revision: string, signal?: AbortSignal): Promise<string | undefined> {
        const file = await this.files.read(OK_CONFIG_PATH, revision, signal);

        if (CommonUtils.isNull(file)) {
            return undefined;
        }

        try {
            const dir = OkConfigSchema.pick({ content: true })
                .parse(parse(file.content, { schema: 'core', uniqueKeys: true }) ?? {}).content?.dir;

            return CommonUtils.isNil(dir) ? undefined : posix.join(dir, './');
        } catch {
            return undefined;
        }
    }
}
