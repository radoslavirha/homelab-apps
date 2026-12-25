import { z } from 'zod';

/**
 * Sign-in with an API key, as a variant of the `auth` block. It is not part of `AuthConfigSchema`:
 * a UI that supports it adds it to its own schema, and every other UI goes on refusing it.
 */
export const LocalApiKeyAuthConfigSchema = z.object({
    type: z.literal('local-api-key')
        .describe('Users sign in with their own API key, which the browser remembers until they log out. For an API that runs its verifier of the same name. A workaround for when there is no IdP.')
});

export type LocalApiKeyAuthConfig = z.infer<typeof LocalApiKeyAuthConfigSchema>;
