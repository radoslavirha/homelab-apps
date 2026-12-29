// Kept apart from `TestFakes.ts`: importing `@radoslavirha/tsed-auth` registers its `AuthenticationService`
// provider, which a unit spec on `PlatformTest.create` cannot build without the app's `AuthProvider`.
import { AuthConfigSchemaFactory, VerifierType } from '@radoslavirha/auth';
import { AuthenticationService } from '@radoslavirha/tsed-auth';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';

/** The subject every request gets when it sends no `X-User` label. */
export const UNAUTHENTICATED_SUBJECT = 'developer';

/** The unverified header the entry reads a subject label from. */
export const UNAUTHENTICATED_SUBJECT_HEADER = 'X-User';

export class UnauthenticatedAuth {
    /**
     * A `PlatformTest.bootstrap` import that replaces the app's `AuthProvider` with an
     * `unauthenticated` `IDP` entry granting `roles` — the config a deployment without an IdP sets,
     * parsed by the same schema `ConfigModel` uses.
     */
    public static provider(roles: string[]): { token: typeof AuthenticationService; use: AuthenticationService } {
        return {
            token: AuthenticationService,
            use: new AuthenticationService(AuthConfigSchemaFactory.create(Object.values(AuthMethod)).parse({
                [AuthMethod.Idp]: {
                    type: VerifierType.Unauthenticated,
                    roles,
                    defaultSubject: UNAUTHENTICATED_SUBJECT,
                    subjectHeader: UNAUTHENTICATED_SUBJECT_HEADER
                }
            }))
        };
    }
}
