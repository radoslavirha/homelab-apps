import { CommonUtils } from '@radoslavirha/utils';
import { Store, decorateMethodsOf, decoratorTypeOf, DecoratorTypes, useDecorators } from '@tsed/core';
import { UseAuth } from '@tsed/platform-middlewares';
import { ParamTypes, UseParam, UsePipe } from '@tsed/platform-params';
import { Returns, Security } from '@tsed/schema';
import { AuthGuard } from './AuthGuard.js';
import type { AuthGuardOptions } from './AuthGuard.js';
import { PrincipalPipe } from './PrincipalPipe.js';
import { RoleRequirements } from './RoleRequirements.js';

/**
 * The name of the OpenAPI security scheme these decorators reference.
 *
 * The app declares the scheme itself, with `SwaggerSecurityScheme.BEARER_JWT` of
 * `@radoslavirha/tsed-swagger`. The name is written out here, because one string
 * is no reason to depend on Swagger. OpenAPI requires the two names to match, so
 * `decorators.spec.ts` compares them.
 */
export const BEARER_JWT_SCHEME = 'BEARER_JWT';

/**
 * Requires a verified caller, and says so in the OpenAPI document.
 *
 * **Apply it to the controller class, not to individual methods.** Ts.ED's
 * `UseAuth` decorates every method of a class it is put on, so one decorator
 * protects the whole controller and a route added tomorrow is protected the
 * moment it is written. Protecting method by method is the arrangement where the
 * next route is one forgotten decorator away from being public. A controller that
 * extends another needs its own `@Authenticate`: the one on the parent covers the
 * routes that are inherited, not those the subclass adds.
 *
 * Everything it adds to the document is standard OpenAPI 3: a `security`
 * requirement naming the bearer scheme, and the two responses a caller can
 * actually receive from the guard. No vendor extensions, nothing invented.
 *
 * ```ts
 * @Controller('/documents')
 * @Authenticate(AuthMethod.Idp)
 * export class DocumentsController { }
 * ```
 *
 * **At least one method is required, and they name callers rather than a
 * mechanism.** A method says which set of callers the endpoint admits; how their
 * credentials are checked is the `type` inside that entry's configuration. So an
 * endpoint can admit people without also admitting the cluster's ServiceAccount
 * tokens, even though both arrive as JWTs.
 *
 * **Several methods means "any of these", tried in the order given**, and each
 * one looks for its own credential — so listing `Idp` before `ApiKey` does not
 * refuse a caller who sent only a key. The first that verifies wins; if none
 * does, the refusal reports the most telling failure rather than the last, so a
 * JWKS outage answers `503` instead of being overwritten by a later "no key
 * present" `401`.
 *
 * ```ts
 * @Authenticate(AuthMethod.Idp, AuthMethod.ApiKey)   // either
 * ```
 *
 * **A method-level `@Authenticate` replaces the class-level one; it does not add
 * to it.** So widening a route is always written on the route, in full, and can
 * never be an emergent property of two decorators meeting. If an endpoint under
 * a class-level `Idp` should also take an API key, it names both.
 *
 * `AuthMethod` above is the **service's own** enum, not this package's: which
 * callers a service admits is not something a shared package can name. Since
 * that same enum keys the configuration,
 * `AuthConfigSchemaFactory.create(Object.values(AuthMethod))` makes a deployment that
 * never configured a method fail at boot instead of at the first request.
 */
export const Authenticate = (...methods: [string, ...string[]]): ClassDecorator & MethodDecorator =>
    useDecorators(UseAuth(AuthGuard, { methods: AuthGuard.encodeMethods(methods) }), documentAuth()) as ClassDecorator & MethodDecorator;

/**
 * Requires the caller to hold at least one of these roles.
 *
 * Authorization, on top of the authentication `@Authenticate` performs — so it
 * is a `403`, never a `401`. The credential is good; re-authenticating cannot
 * help, and telling the caller to sign in again would send them round a loop
 * that has no exit.
 *
 * It needs an `@Authenticate` on the same route or its class: without one there
 * is no caller to check, and the route answers `500`.
 *
 * Works on a class, on a method, or on both:
 *
 * ```ts
 * @Controller('/documents')
 * @Authenticate(AuthMethod.Idp)
 * @RequireRoles('documents.reader')        // the floor for every route here
 * export class DocumentsController {
 *     @Get('/')
 *     list() {}                            // reader
 *
 *     @Delete('/:id')
 *     @RequireRoles('documents.admin')     // reader AND admin
 *     remove() {}
 * }
 * ```
 *
 * **"Or" within one decorator, "and" between them.** `('a', 'b')` reads as
 * "a or b". Stacking a second decorator adds a requirement rather than replacing
 * the first, so a method can only ever narrow what its class allowed — never
 * widen it.
 *
 * That is not a convention, it is the merge Ts.ED already performs. Endpoint
 * options concatenate arrays, so a flat `string[]` would have turned the example
 * above into `['documents.reader', 'documents.admin']` and — under "any one is
 * enough" — let a reader delete. Storing each decorator's roles as its own inner
 * array turns the same concatenation into the safe reading.
 *
 * **No argument admits every caller who signed in,** as if the decorator were not
 * there.
 *
 * **Exact strings, no hierarchy.** Whether `admin` implies `reader` belongs to
 * whoever issues the roles: a token lists every role its holder effectively has.
 * Implying it here would make the token stop describing what its holder can do,
 * and oblige every other consumer to keep the same ordering table.
 *
 * In the document it adds a `403` whose description names the effective
 * requirement. That is plain OpenAPI 3 and shows up in Swagger UI. The tempting
 * alternative — putting the roles in the security requirement as
 * `{ BEARER_JWT: ['documents.admin'] }` — is **invalid** here: the spec requires
 * that array to be empty for a scheme of `type: http`, and `BEARER_JWT` is one.
 * It would render, and it would be wrong.
 */
export const RequireRoles = (...roles: string[]): ClassDecorator & MethodDecorator =>
    useDecorators(UseAuth(AuthGuard, { roles: [roles] }), documentRoles()) as ClassDecorator & MethodDecorator;

/**
 * Puts the `403` on every method, reading the *effective* requirement.
 *
 * Same shape as `documentAuth` and for the same reason: a class decorator has to
 * reach the methods itself. It reads the store rather than the arguments it was
 * called with, so a method carrying its own `@RequireRoles` documents the
 * combined requirement instead of only the half nearest to it.
 */
const documentRoles = (): ClassDecorator & MethodDecorator =>
    ((...args: Parameters<MethodDecorator>) => {
        if (decoratorTypeOf(args) === DecoratorTypes.CLASS) {
            decorateMethodsOf(args[0] as unknown as new (...a: unknown[]) => unknown, documentRolesMethod());
            return;
        }

        return documentRolesMethod()(...args) as void;
    }) as ClassDecorator & MethodDecorator;

const documentRolesMethod = (): MethodDecorator =>
    ((target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
        const options = Store.fromMethod(target, propertyKey).get(AuthGuard) as AuthGuardOptions | undefined;

        // `@Anonymous()` wins: a route nobody has to authenticate for cannot
        // meaningfully refuse anyone for lacking a role.
        if (options?.anonymous === true) {
            return descriptor;
        }

        const requirements = (options?.roles ?? []).filter((anyOf) => !CommonUtils.isEmpty(anyOf));
        if (CommonUtils.isEmpty(requirements)) {
            return descriptor;
        }

        return Returns(403).Description(RoleRequirements.describe(requirements))(
            target,
            propertyKey,
            descriptor
        ) as PropertyDescriptor;
    }) as MethodDecorator;

/**
 * Opens one endpoint to anonymous callers.
 *
 * The explicit allowlist. It sits on the route it opens, so reviewing what is
 * public means reading the controller rather than cross-referencing a config file.
 *
 * The guard looks at no credential on such a route, so there is no
 * `@CurrentPrincipal()` either, also for a caller who sent a valid token.
 *
 * In the document it emits `security: []`, which is OpenAPI's own way of saying
 * "this operation overrides the requirement and needs nothing" — so Swagger UI
 * stops offering the padlock on exactly the routes that ignore it.
 */
export const Anonymous = (): MethodDecorator =>
    useDecorators(UseAuth(AuthGuard, { anonymous: true }), Security([])) as MethodDecorator;

/**
 * Injects the verified caller, or `undefined`.
 *
 * `undefined` on a route without a guard and on an `@Anonymous()` one, and never a
 * fabricated stand-in: a fake subject written to an audit column is worse than an
 * empty one, because later it cannot be told apart from a real one.
 */
export const CurrentPrincipal = (): ParameterDecorator =>
    useDecorators(
        UseParam({ paramType: ParamTypes.$CTX, useMapper: false, useValidation: false }),
        UsePipe(PrincipalPipe)
    );

/**
 * Adds the security requirement and the guard's own responses.
 *
 * Applied per method rather than once on the class, because a method already
 * marked `@Anonymous()` must keep its `security: []` override. Method decorators
 * run before class decorators, so by the time this reaches a class the anonymous
 * marker is already in the store and can be honoured — which is what keeps the
 * padlock off the routes that do not need one.
 */
const documentAuth = (): ClassDecorator & MethodDecorator =>
    ((...args: Parameters<MethodDecorator>) => {
        const type = decoratorTypeOf(args);

        if (type === DecoratorTypes.CLASS) {
            decorateMethodsOf(args[0] as unknown as new (...a: unknown[]) => unknown, documentMethod());
            return;
        }

        return documentMethod()(...args) as void;
    }) as ClassDecorator & MethodDecorator;

const documentMethod = (): MethodDecorator =>
    ((target: object, propertyKey: string | symbol, descriptor: PropertyDescriptor) => {
        const options = Store.fromMethod(target, propertyKey).get(AuthGuard) as AuthGuardOptions | undefined;

        // `@Anonymous()` has already written `security: []`. Adding the scheme
        // now would put the padlock back on a route that ignores it.
        if (options?.anonymous === true) {
            return descriptor;
        }

        return useDecorators(
            Security(BEARER_JWT_SCHEME),
            Returns(401).Description('Authentication required, or the credential was refused.'),
            Returns(503).Description('The credential could not be verified — try again.')
        )(target, propertyKey, descriptor) as PropertyDescriptor;
    }) as MethodDecorator;
