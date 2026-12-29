import type { AxiosInstance } from 'axios';

/**
 * Remembers which errors the client of the token request rejected with.
 *
 * Such an error passes unchanged through the client of the API, whose request was never sent, and
 * looks like a failure of the call there. The mark is kept beside the error, so that it holds for an
 * error of any kind: an answer, a timeout or an open circuit.
 */
export class TokenRequestFailures {
    private static readonly errors = new WeakSet<Error>();

    /** @param instance The client that requests the token. */
    public static attach(instance: AxiosInstance): void {
        instance.interceptors.response.use(
            (response) => response,
            (error: unknown) => {
                if (error instanceof Error) {
                    TokenRequestFailures.errors.add(error);
                }

                return Promise.reject(error);
            }
        );
    }

    public static has(error: unknown): boolean {
        return error instanceof Error && TokenRequestFailures.errors.has(error);
    }
}
