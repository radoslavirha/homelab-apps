import { z } from 'zod';
import { VerifierSchema } from './auth.schema.js';

/**
 * The `auth` block tied to the methods a service's routes actually ask for.
 *
 * A service names what its own code depends on, and Zod then refuses a
 * configuration that is missing it — at boot, naming the path.
 *
 * ```ts
 * enum AuthMethod { Idp = 'IDP' }
 *
 * auth: AuthConfigSchemaFactory.create(Object.values(AuthMethod))
 * ```
 *
 * Each named method becomes a **required** key, so a configuration that forgets
 * one fails at boot with `auth.IDP` in the error rather than at the first request
 * to a route decorated `@Authenticate(AuthMethod.Idp)`.
 *
 * Strict, so a `USRE` typo is a rejected key rather than a silently stripped one
 * — Zod's default would leave the service with no verifier, booting healthy and
 * answering 500 on its first guarded request.
 */
export class AuthConfigSchemaFactory {
    public static create<M extends string>(
        methods: readonly M[]
    ): z.ZodObject<Record<M, typeof VerifierSchema>, z.core.$strict> {
        const shape = Object.fromEntries(
            methods.map(method => [method, VerifierSchema])
        ) as Record<M, typeof VerifierSchema>;

        return z.strictObject(shape);
    }
}
