import { z } from 'zod';
import { VerifierSchema } from './auth.schema.js';

/**
 * The `auth` block tied to the methods a service's routes actually ask for.
 *
 * The counterpart of `createExternalApisSchema`, and for the same reason: a
 * service names what its own code depends on, and Zod then refuses a
 * configuration that is missing it — at boot, naming the path.
 *
 * ```ts
 * // apis/<api>/src/models/config/AuthMethod.enum.ts
 * export enum AuthMethod { Idp = 'IDP' }
 *
 * // apis/<api>/src/models/config/ConfigModel.ts
 * auth: AuthConfigSchemaFactory.create(Object.values(AuthMethod))
 * ```
 *
 * Each named method becomes a **required** key, so a deployment that forgets one
 * fails at boot with `auth.IDP` in the error rather than at the first request to
 * a route decorated `@Authenticate(AuthMethod.Idp)`. A map is what makes that
 * possible at all: a key can be required, where an array element can only be
 * counted after the fact.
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
