import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import type { GraphFilterGroup } from '../models/GraphFilterGroup.js';

const SOURCES = ['metadata', 'computed'] as const;

/**
 * Parses the repeatable `filter` parameter of the graph: `<source>.<key>:<value>`, e.g.
 * `metadata.type:spec`. `source` is the column, `metadata` or `computed`, ended by the first `.`;
 * the key ends at the first `:` after it, the rest is the value, which may hold `:`, `.` or `,`.
 * The same source and key repeated are alternatives ("any of"); different keys must all match.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class GraphFilterParser {
    public parse(raw: string | readonly string[] | undefined): GraphFilterGroup[] {
        const entries = CommonUtils.isUndefined(raw) ? [] : StringUtils.isString(raw) ? [raw] : raw;
        const groups = new Map<string, { source: GraphFilterGroup['source']; key: string; values: string[] }>();

        for (const entry of entries) {
            const dot = entry.indexOf('.');
            const colon = entry.indexOf(':', dot + 1);
            const source = entry.slice(0, Math.max(dot, 0));
            const key = colon > dot ? entry.slice(dot + 1, colon) : '';
            const value = colon > dot ? entry.slice(colon + 1) : '';

            if (dot < 0 || !SOURCES.some((known) => known === source)) {
                throw new BadRequest(`Invalid filter "${entry}": the source is ${SOURCES.join(' or ')}, as in metadata.type:spec.`);
            }

            if (!StringUtils.isNotEmpty(key) || !StringUtils.isNotEmpty(value)) {
                throw new BadRequest(`Invalid filter "${entry}": expected <source>.<key>:<value>.`);
            }

            const id = `${source}.${key}`;
            const group = groups.get(id) ?? { source: source as GraphFilterGroup['source'], key, values: [] };

            if (!group.values.includes(value)) {
                group.values.push(value);
            }

            groups.set(id, group);
        }

        return [...groups.values()];
    }
}
