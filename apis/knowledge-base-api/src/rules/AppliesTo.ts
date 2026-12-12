import { CommonUtils } from '@radoslavirha/utils';
import picomatch from 'picomatch';

type Matcher = (path: string) => boolean;

/**
 * A mapping's `appliesTo`, compiled, read as OpenKnowledge reads it: globs over content-relative
 * paths without extension (`specs/auth/spec`, not `specs/auth/spec.md`); a leading `!` excludes; a
 * document is in scope when it matches a positive glob and no negated one. A list without a
 * positive glob gains an implicit `**`, and an empty list means every document.
 *
 * A glob that does not compile — an empty one, an unclosed `[`, `(` or `{` — matches nothing and is
 * reported, so it never widens a mapping.
 */
export class AppliesTo {
    private constructor(
        private readonly includes: readonly Matcher[],
        private readonly excludes: readonly Matcher[],
        /** Whether a positive glob was written, compiled or not: a broken one must not turn into `**`. */
        private readonly positive: boolean
    ) {}

    /** Compiles `globs`; each one that does not compile is pushed to `problems` and dropped. */
    public static compile(globs: readonly string[], problems: string[]): AppliesTo {
        const includes: Matcher[] = [];
        const excludes: Matcher[] = [];
        let positive = false;

        for (const glob of globs) {
            const negated = glob.startsWith('!');
            const pattern = negated ? glob.slice(1) : glob;

            positive ||= !negated;

            const matcher = AppliesTo.matcher(pattern, glob, problems);

            if (CommonUtils.notNull(matcher)) {
                (negated ? excludes : includes).push(matcher);
            }
        }

        return new AppliesTo(includes, excludes, positive);
    }

    /** Whether a document at `path` (content-relative, without extension) is in scope. */
    public matches(path: string): boolean {
        const included = this.positive ? this.includes.some((matcher) => matcher(path)) : true;

        return included && !this.excludes.some((matcher) => matcher(path));
    }

    private static matcher(pattern: string, glob: string, problems: string[]): Matcher | null {
        try {
            // `strictBrackets`: an unclosed bracket is an error, not a literal character.
            return picomatch(pattern, { strictBrackets: true });
        } catch (error) {
            problems.push(`appliesTo glob "${glob}" does not compile: ${error instanceof Error ? error.message : String(error)}`);

            return null;
        }
    }
}
