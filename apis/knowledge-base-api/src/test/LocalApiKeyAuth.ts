// Kept apart from `TestFakes.ts`: importing `@radoslavirha/tsed-auth` registers its `AuthenticationService`
// provider, which a unit spec on `PlatformTest.create` cannot build without the app's `AuthProvider`.
import { AuthConfigSchemaFactory, VerifierType } from '@radoslavirha/auth';
import { AuthenticationService } from '@radoslavirha/tsed-auth';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';

export class LocalApiKeyAuth {
    /** The `Authorization` header of a configured user. */
    public static bearer(user: string): string {
        return `Bearer ${LocalApiKeyAuth.key(user)}`;
    }

    /**
     * A `PlatformTest.bootstrap` import that replaces the app's `AuthProvider` with a `local-api-key`
     * `IDP` entry of `users` (name → the roles it holds) — the config a deployment without an IdP
     * sets, parsed by the same schema `ConfigModel` uses.
     */
    public static provider(users: Record<string, string[]>): { token: typeof AuthenticationService; use: AuthenticationService } {
        return {
            token: AuthenticationService,
            use: new AuthenticationService(AuthConfigSchemaFactory.create(Object.values(AuthMethod)).parse({
                [AuthMethod.Idp]: {
                    type: VerifierType.LocalApiKey,
                    users: Object.fromEntries(Object.entries(users)
                        .map(([name, roles]) => [name, { key: { source: 'value', value: LocalApiKeyAuth.key(name) }, roles }]))
                }
            }))
        };
    }

    private static key(user: string): string {
        return `test-key-of-${user}-not-a-real-one`;
    }
}
