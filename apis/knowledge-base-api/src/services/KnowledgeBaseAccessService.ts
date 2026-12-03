import { RoleMapping, type Principal } from '@radoslavirha/auth';
import { PrincipalService } from '@radoslavirha/tsed-auth';
import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { Forbidden, NotFound } from '@tsed/exceptions';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { ConfigService } from './ConfigService.js';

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
        private readonly principals: PrincipalService
    ) {}

    /** Every knowledge base the caller may read; `403` when there is none. */
    public readable(): KnowledgeBaseConfig[] {
        return this.resolve(undefined, KnowledgeBaseRole.Reader);
    }

    /**
     * The KBs named in `requested` (comma-separated), each one the caller must hold `level` in; or,
     * when it is empty, every KB the caller holds `level` in.
     */
    public resolve(requested: string | undefined, level: KnowledgeBaseRole = KnowledgeBaseRole.Reader): KnowledgeBaseConfig[] {
        const caller = this.principals.require();
        const ids = [...new Set(DefaultsUtil.string(requested, '').split(',').map((id) => id.trim()).filter((id) => StringUtils.isNotEmpty(id)))];

        if (CommonUtils.isEmpty(ids)) {
            const granted = this.configService.config.knowledgeBases.filter((kb) => new RoleMapping(kb.roles).holds(caller, level));

            if (CommonUtils.isEmpty(granted)) {
                throw new Forbidden('Insufficient permissions.');
            }

            return granted;
        }

        return ids.map((id) => this.require(caller, id, level));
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
