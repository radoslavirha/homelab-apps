import { useState } from 'react';
import type React from 'react';
import { Alert, Button } from '@mantine/core';

export interface SignInButtonProps {
    /** Starts the sign-in. It rejects when the sign-in service cannot be reached; the button then says so. */
    readonly onSignIn: () => Promise<void>;
}

/** The way to sign in where a sign-in service asks for the password. Goes into `SignIn`. */
export const SignInButton = ({ onSignIn }: SignInButtonProps): React.JSX.Element => {
    const [failed, setFailed] = useState(false);

    const signIn = async (): Promise<void> => {
        setFailed(false);
        try {
            await onSignIn();
        } catch {
            setFailed(true);
        }
    };

    return (
        <>
            <Button onClick={() => void signIn()}>Sign in</Button>
            {failed && <Alert color="red">Could not reach the sign-in service. Try again.</Alert>}
        </>
    );
};
