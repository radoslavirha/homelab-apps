/**
 * Why a runtime config could not be used.
 *
 * Callers branch on this rather than matching message text, so the guidance
 * shown to a developer can differ from the guidance shown to an operator.
 */
export type RuntimeConfigErrorReason =
    /** The file was not served (404, or any non-2xx). */
    | 'not-found'
    /** The body was a web page — usually an SPA fallback returning index.html. */
    | 'web-page'
    /** The body was not JSON: cut off, or with a syntax error. */
    | 'not-json'
    /** Valid JSON, but the schema rejected it. */
    | 'invalid'
    /** The request never completed — offline, DNS, TLS. */
    | 'network';

/**
 * What to do about each reason. In Kubernetes a bad config is caught by the validating initContainer long before the
 * browser sees it, so whoever reads this has a local run or a hand-edited file.
 */
const HINTS: Record<RuntimeConfigErrorReason, string> = {
    'not-found': 'Create public/config.json, or mount it as a ConfigMap at /usr/share/nginx/html/config.json.',
    'web-page': 'In development, copy public/config.example.json to public/config.json. On a server, nginx must serve config.json before the SPA catch-all.',
    'not-json': 'config.json was served, but it is cut off or has a syntax error.',
    'invalid': 'config.json was loaded but does not match the schema in src/runtime/RuntimeConfig.ts.',
    'network': 'The config request never completed — check the dev server or the network.'
};

export class RuntimeConfigError extends Error {
    public readonly reason: RuntimeConfigErrorReason;

    public constructor(reason: RuntimeConfigErrorReason, message: string, options?: ErrorOptions) {
        super(message, options);
        this.name = 'RuntimeConfigError';
        this.reason = reason;
    }

    /** What to do about `error`, or `undefined` when it is not about the runtime config. */
    public static hintFor(error: unknown): string | undefined {
        return error instanceof RuntimeConfigError ? HINTS[error.reason] : undefined;
    }
}
