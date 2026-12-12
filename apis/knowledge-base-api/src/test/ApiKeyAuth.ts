// Kept apart from `TestFakes.ts` for the reason `TestTokens.ts` is: importing `@radoslavirha/tsed-auth`
// registers its `AuthenticationService` provider, which a unit spec cannot build.
import { AuthConfigSchemaFactory, VerifierType } from '@radoslavirha/auth';
import { AuthenticationService } from '@radoslavirha/tsed-auth';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';

export class ApiKeyAuth {
    /** The `Authorization` header of a configured user. */
    public static bearer(user: string): string {
        return `Bearer ${ApiKeyAuth.key(user)}`;
    }

    /**
     * A `PlatformTest.bootstrap` import that replaces the app's `AuthProvider` with an `api-key`
     * `IDP` entry of `users` (name → the roles it holds) — the config a deployment without an IdP
     * sets, parsed by the same schema `ConfigModel` uses.
     */
    public static provider(users: Record<string, string[]>): { token: typeof AuthenticationService; use: AuthenticationService } {
        return {
            token: AuthenticationService,
            use: new AuthenticationService(AuthConfigSchemaFactory.create(Object.values(AuthMethod)).parse({
                [AuthMethod.Idp]: {
                    type: VerifierType.ApiKey,
                    users: Object.fromEntries(Object.entries(users)
                        .map(([name, roles]) => [name, { key: { source: 'value', value: ApiKeyAuth.key(name) }, roles }]))
                }
            }))
        };
    }

    private static key(user: string): string {
        return `test-key-of-${user}-not-a-real-one`;
    }
}
