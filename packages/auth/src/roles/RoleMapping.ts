import { StringUtils } from '@radoslavirha/utils';
import { z } from 'zod';
import type { Principal } from '../Principal.js';

/** The IdP roles mapped to one level. */
export type RoleList = string[];

/** Each level an app declares, mapped to the IdP roles that grant it. A missing level is held by nobody. */
export type RoleMappingConfig<L extends string> = Partial<Record<L, RoleList>>;

/**
 * One IdP role or several for a level. A single string is shorthand for a list of one.
 */
const RoleListSchema = z.preprocess(
    (value) => (StringUtils.isString(value) ? [value] : value),
    z.array(z.string().min(1)).min(1)
).describe('IdP roles that grant this level: one string, or a list of them. A caller holding any of them holds the level.');

/**
 * Authorization by **level**: an app's own permission levels (`READER`, `EDITOR`, …), each mapped in
 * configuration to the IdP roles that grant it.
 *
 * The code names levels, never IdP roles. Which strings a token carries is configuration, so
 * changing the IdP or its naming is a config change. The app declares its levels as an enum, builds
 * its config schema with `RoleMapping.schema(Object.values(Level))`, and checks a caller with
 * `new RoleMapping(config.roles).holds(principal, Level.Editor)`.
 *
 * Levels are compared as exact strings, with no hierarchy: whether an editor may also read is
 * decided by the mapping (list the editor role under the reader level too), or by an IdP that puts
 * the lower roles in the token itself — never by this class.
 */
export class RoleMapping<L extends string> {
    /** The schema of one level's roles: one string or a list, read as a list. */
    public static readonly ROLE_LIST_SCHEMA = RoleListSchema;

    public constructor(private readonly mapping: RoleMappingConfig<L>) {}

    /**
     * A schema mapping every level in `levels` to its IdP roles, each level required. Make it
     * `.partial()` where a level may be left out (held by nobody).
     *
     * @param levels - The app's levels, typically `Object.values(Level)`.
     * @param descriptions - Optional per-level description, for the config documentation.
     */
    public static schema<L extends string>(
        levels: readonly L[],
        descriptions: Partial<Record<L, string>> = {}
    ): z.ZodObject<Record<L, typeof RoleListSchema>> {
        const shape = Object.fromEntries(levels.map((level) => {
            const description = descriptions[level];

            return [level, StringUtils.isNotEmpty(description) ? RoleListSchema.describe(description) : RoleListSchema];
        })) as Record<L, typeof RoleListSchema>;

        return z.object(shape);
    }

    /** Whether `principal` holds `level`: one of its roles is mapped to it. */
    public holds(principal: Pick<Principal, 'roles'>, level: L): boolean {
        return (this.mapping[level] ?? []).some((role) => principal.roles.includes(role));
    }

    /** Every level `principal` holds, in the mapping's key order. Empty: it holds none. */
    public levelsOf(principal: Pick<Principal, 'roles'>): L[] {
        return (Object.keys(this.mapping) as L[]).filter((level) => this.holds(principal, level));
    }

    /** Every IdP role the mapping names, each once — e.g. what an `unauthenticated` entry should grant. */
    public roles(): string[] {
        return [...new Set(Object.values<RoleList | undefined>(this.mapping).flatMap((roles) => roles ?? []))];
    }
}
