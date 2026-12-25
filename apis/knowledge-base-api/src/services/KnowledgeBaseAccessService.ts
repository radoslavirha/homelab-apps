import { RoleMapping, type Principal } from '@radoslavirha/auth';
import { PrincipalService } from '@radoslavirha/tsed-auth';
import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { Forbidden, NotFound } from '@tsed/exceptions';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { ConfigService } from './ConfigService.js';
import { KnowledgeBaseIdService } from './KnowledgeBaseIdService.js';
import { KnowledgeBaseSettingsService } from './KnowledgeBaseSettingsService.js';

/**
 * What a caller may do in which knowledge base — the whole of this API's authorization. Each
 * knowledge base maps its levels to IdP roles (`knowledgeBases[].roles`); a route names the level
 * it needs, and this checks it against the caller of the request being handled, read from
 * `PrincipalService` rather than passed down from the controller. The routes themselves only
 * require a verified caller (`@Authenticate`).
 *
 * - A knowledge base the caller holds **no** level in answers the same `404` as one that does not
 *   exist, so the response does not tell anyone which knowledge bases exist.
 * - One the caller can see but lacks the level for is a `403`.
 * - A caller with the level in no knowledge base at all, asking for all of them, is a `403`.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseAccessService {
    public constructor(
        private readonly configService: ConfigService,
        private readonly principals: PrincipalService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly settings: KnowledgeBaseSettingsService
    ) {}

    /** Every knowledge base the caller may read; `403` when there is none. */
    public readable(): KnowledgeBaseConfig[] {
        return this.resolve(undefined, KnowledgeBaseRole.Reader);
    }

    /** The highest level the caller holds in a knowledge base it reads: admin, else editor, else reader. */
    public level(kb: KnowledgeBaseConfig): KnowledgeBaseRole {
        const caller = this.principals.require();
        const roles = new RoleMapping(kb.roles);

        return [KnowledgeBaseRole.Admin, KnowledgeBaseRole.Editor].find((level) => roles.holds(caller, level)) ?? KnowledgeBaseRole.Reader;
    }

    /**
     * As {@link resolve}, for a call that uses the knowledge bases: a named one without a valid id in
     * `kb.yaml`, or whose settings cannot be resolved, is a `503`; when none is named, such ones are
     * left out (`503` if that leaves none).
     */
    public async serving(requested: string | undefined, level: KnowledgeBaseRole = KnowledgeBaseRole.Reader): Promise<KnowledgeBaseConfig[]> {
        const resolved = this.resolve(requested, level);

        if (CommonUtils.isEmpty(this.requestedIds(requested))) {
            return this.settings.served(await this.ids.served(resolved));
        }

        await Promise.all(resolved.map(async (kb) => {
            await this.ids.require(kb);
            await this.settings.require(kb);
        }));

        return resolved;
    }

    /**
     * The KBs named in `requested` (comma-separated), each one the caller must hold `level` in; or,
     * when it is empty, every KB the caller holds `level` in.
     */
    public resolve(requested: string | undefined, level: KnowledgeBaseRole = KnowledgeBaseRole.Reader): KnowledgeBaseConfig[] {
        const caller = this.principals.require();
        const ids = this.requestedIds(requested);

        if (CommonUtils.isEmpty(ids)) {
            const granted = this.configService.config.knowledgeBases.filter((kb) => new RoleMapping(kb.roles).holds(caller, level));

            if (CommonUtils.isEmpty(granted)) {
                throw new Forbidden('Insufficient permissions.');
            }

            return granted;
        }

        return ids.map((id) => this.require(caller, id, level));
    }

    private requestedIds(requested: string | undefined): string[] {
        return [...new Set(DefaultsUtil.string(requested, '').split(',').map((id) => id.trim()).filter((id) => StringUtils.isNotEmpty(id)))];
    }

    private require(caller: Principal, id: string, level: KnowledgeBaseRole): KnowledgeBaseConfig {
        const kb = this.configService.config.knowledgeBases.find((candidate) => candidate.id === id);

        if (CommonUtils.isUndefined(kb)) {
            throw new NotFound('Knowledge base not found.');
        }

        const roles = new RoleMapping(kb.roles);

        if (CommonUtils.isEmpty(roles.levelsOf(caller))) {
            throw new NotFound('Knowledge base not found.');
        }

        if (!roles.holds(caller, level)) {
            throw new Forbidden('Insufficient permissions.');
        }

        return kb;
    }
}
