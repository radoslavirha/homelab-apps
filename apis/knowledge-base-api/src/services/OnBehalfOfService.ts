import { LOCAL_API_KEY_ISSUER, PrincipalKind, UNAUTHENTICATED_ISSUER } from '@radoslavirha/auth';
import { PrincipalService } from '@radoslavirha/tsed-auth';
import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { Forbidden } from '@tsed/exceptions';
import { ON_BEHALF_OF_HEADER } from '../models/OnBehalfOf.js';
import { DocumentValidationService } from './DocumentValidationService.js';

/**
 * Who a write is for. The name ends up in the commit's trailer, so only a caller trusted to speak
 * for others may choose it:
 *
 * - **A service** (`subjectKind: service` of its trusted issuer) names the person in `On-Behalf-Of`,
 *   and must: its own `sub` is a service account, nobody's username.
 * - **Any other verified caller** writes as itself, under its token's `sub`. A header naming somebody
 *   else is refused rather than ignored, or the commit would carry another name than the caller asked for.
 * - **Under an `unauthenticated` or `local-api-key` auth entry** the header is taken from everybody, and
 *   without it the write is for the caller's own subject (the `unauthenticated` entry's
 *   `defaultSubject` or its unverified `subjectHeader` label; the name of the `local-api-key` user).
 *   A direct REST caller (curl) can then write without naming anyone, and the MCP, which always
 *   sends the header, is unaffected.
 *
 * A header that is present but malformed is refused for every caller.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class OnBehalfOfService {
    public constructor(
        private readonly principals: PrincipalService,
        private readonly validation: DocumentValidationService
    ) {}

    public resolve(header: string | undefined): string {
        const principal = this.principals.require();
        const withoutIdp = principal.issuer === UNAUTHENTICATED_ISSUER || principal.issuer === LOCAL_API_KEY_ISSUER;
        const isService = principal.kind === PrincipalKind.Service && !withoutIdp;

        if (CommonUtils.isNil(header)) {
            return this.validation.onBehalfOf(isService ? undefined : principal.subject);
        }

        const name = this.validation.onBehalfOf(header);

        if (!isService && !withoutIdp && name !== principal.subject) {
            throw new Forbidden(`${ON_BEHALF_OF_HEADER} may name somebody else only when a service sends it. Leave it out to write as yourself.`);
        }

        return name;
    }
}
