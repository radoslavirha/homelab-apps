/** The role requirements a route carries (`@RequireRoles`), as the API document states them. */
export class RoleRequirements {
    /**
     * The requirement as a sentence, so the document says what the guard does.
     *
     * One entry reads "one of: a, b"; several read "(a or b) and (c)", which is the
     * only spelling that makes the nesting visible to somebody holding a token and
     * wondering why they got a `403`.
     */
    public static describe(requirements: readonly (readonly string[])[]): string {
        if (requirements.length === 1) {
            const [only] = requirements;
            return only!.length === 1 ? `Requires role ${only![0]}.` : `Requires one of: ${only!.join(', ')}.`;
        }

        return `Requires ${requirements.map((anyOf) => `(${anyOf.join(' or ')})`).join(' and ')}.`;
    }
}
