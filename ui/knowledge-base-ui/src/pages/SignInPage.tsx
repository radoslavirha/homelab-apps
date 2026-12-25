import { Button } from '@mantine/core';
import { useAuth } from '@radoslavirha/ui-auth';
import { SignIn } from '@radoslavirha/ui-kit';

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

    return (
        <SignIn title="Knowledge Base">
            <Button onClick={() => void login()}>Sign in</Button>
        </SignIn>
    );
};
