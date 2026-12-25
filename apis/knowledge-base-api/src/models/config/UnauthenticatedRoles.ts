import { RoleMapping, VerifierType } from '@radoslavirha/auth';
import { ArrayUtils, CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import { AuthMethod } from './AuthMethod.enum.js';
import { KnowledgeBaseConfigSchema } from './KnowledgeBaseConfig.js';

/**
 * What an `unauthenticated` `IDP` entry grants when it names no `roles`: every IdP role the
 * knowledge bases map, so a local caller may do everything in every knowledge base.
 * `@radoslavirha/auth` keeps `roles` required — this default is the app's, because only the app
 * knows its roles, and they are configuration, not code.
 */
export class UnauthenticatedRoles {
    /**
     * Runs before the config is parsed. Explicit `roles` win; anything else passes through
     * untouched, so the schema still reports it.
     */
    public static fill(value: unknown): unknown {
        // Raw config: a plain object is all the guards below may assume.
        const config = value as Record<string, unknown> | null | undefined;

        if (!ObjectUtils.isPlainObject(config)) {
            return value;
        }

        const auth = config.auth as Record<string, unknown> | null | undefined;

        if (!ObjectUtils.isPlainObject(auth)) {
            return config;
        }

        const idp = auth[AuthMethod.Idp] as Record<string, unknown> | null | undefined;

        if (!ObjectUtils.isPlainObject(idp) || idp.type !== VerifierType.Unauthenticated || CommonUtils.notUndefined(idp.roles)) {
            return config;
        }

        return { ...config, auth: { ...auth, [AuthMethod.Idp]: { ...idp, roles: UnauthenticatedRoles.knowledgeBaseRoles(config.knowledgeBases) } } };
    }

    /**
     * Every IdP role the knowledge bases map, at any level. Each raw entry is parsed with the
     * knowledge base schema, so a single-string level counts as it will at runtime; an entry that
     * does not parse adds nothing (its own error stops the boot).
     */
    private static knowledgeBaseRoles(knowledgeBases: unknown): string[] {
        const roles = (ArrayUtils.isArray(knowledgeBases) ? knowledgeBases : []).flatMap((raw) => {
            const parsed = KnowledgeBaseConfigSchema.safeParse(raw);

            return parsed.success ? new RoleMapping(parsed.data.roles).roles() : [];
        });

        return [...new Set(roles)];
    }
}
