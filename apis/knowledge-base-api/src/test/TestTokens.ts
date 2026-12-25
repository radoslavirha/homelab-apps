// Kept apart from `TestFakes.ts`: importing `@radoslavirha/tsed-auth` registers its `AuthenticationService`
// provider, which a unit spec on `PlatformTest.create` cannot build without the app's `AuthProvider`.
import { TestTokenMinter } from '@radoslavirha/tsed-auth';
import { API_ROLES } from './roles.js';

/** Test tokens, signed with `config/test.json`'s inline key, by what the caller holds. */
export class TestTokens {
    /** The audience of a token minted for some other API; a refusal must not echo it back. */
    public static readonly FOREIGN_AUDIENCE = 'some-other-api';

    public static reader(): Promise<string> {
        return TestTokens.with(API_ROLES.READER);
    }

    /** The person `subject`. Editor inherits reader in Authentik, so the token carries both. */
    public static editor(subject: string): Promise<string> {
        return TestTokenMinter.mint({ subject, claims: { roles: [API_ROLES.READER, API_ROLES.EDITOR] } });
    }

    public static admin(): Promise<string> {
        return TestTokens.with(API_ROLES.READER, API_ROLES.ADMIN);
    }

    public static noRole(): Promise<string> {
        return TestTokens.with();
    }

    /** A token holding exactly `roles`: e.g. a person granted one knowledge base, not the whole API. */
    public static with(...roles: string[]): Promise<string> {
        return TestTokenMinter.mint({ claims: { roles } });
    }

    /** A service's token holding exactly `roles`, from the issuer `config/test.json` marks `subjectKind: service`. */
    public static service(...roles: string[]): Promise<string> {
        return TestTokenMinter.mint({ issuer: 'https://service.issuer.test/', subject: 'ak-knowledge-base-mcp-client_credentials', claims: { roles } });
    }

    /**
     * `Authorization` headers every route must refuse with 401, by what is wrong with them. Each
     * token carries every role, so only the credential itself can be the reason.
     */
    public static async refusedCredentials(): Promise<[reason: string, authorization: string][]> {
        const claims = { roles: [API_ROLES.READER, API_ROLES.ADMIN] };

        return [
            ['a forged signature', `Bearer ${await TestTokenMinter.mint({ secret: 'another-secret-not-real-0000000000', claims })}`],
            ['another audience', `Bearer ${await TestTokenMinter.mint({ audience: TestTokens.FOREIGN_AUDIENCE, claims })}`],
            ['an expired token', `Bearer ${await TestTokenMinter.mint({ expiresIn: '-5m', claims })}`],
            ['a non-bearer scheme', 'Basic dXNlcjpwYXNz']
        ];
    }
}
