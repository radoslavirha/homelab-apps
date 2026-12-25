import { useState } from 'react';
import { useAuth } from '@radoslavirha/ui-auth';

/**
 * What an unauthenticated visitor sees INSTEAD of the app — not alongside it.
 *
 * By the time this renders, the provider has already asked the IdP whether this
 * browser has a session (top-level, prompt=none) and been told it does not. So
 * this page means "no SSO session anywhere", and the button is the deliberate,
 * prompt-ful login.
 */
export const SignInPage = () => {
    const { login } = useAuth();
    const [error, setError] = useState<string>();

    // The redirect needs the issuer's discovery document, so it fails when the sign-in service is unreachable.
    const signIn = async () => {
        setError(undefined);
        try {
            await login();
        } catch {
            setError('Could not reach the sign-in service. Try again.');
        }
    };

    return (
        <section className="signin">
            <h1>Knowledge Base</h1>
            <p>You need to sign in to use this application.</p>
            <button className="btn btn--ghost btn--sm signin__button" onClick={() => void signIn()}>
                Sign in
            </button>
            {error && <p role="alert">{error}</p>}
        </section>
    );
};
