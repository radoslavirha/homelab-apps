import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';

/**
 * Parses an `include` query parameter: a comma-separated list of extras, each one of `allowed`.
 * Gives one boolean per allowed value; 400 for a value not allowed.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class IncludeParser {
    public parse<K extends string>(raw: string | undefined, allowed: readonly K[]): Record<K, boolean> {
        const requested = DefaultsUtil.string(raw, '').split(',').map((part) => part.trim()).filter((part) => StringUtils.isNotEmpty(part));
        const unknown = requested.filter((part) => !allowed.some((known) => known === part));

        if (!CommonUtils.isEmpty(unknown)) {
            throw new BadRequest(`Unknown include: ${unknown.join(', ')}. Use ${allowed.join(' or ')}.`);
        }

        return Object.fromEntries(allowed.map((known) => [known, requested.includes(known)])) as Record<K, boolean>;
    }
}
