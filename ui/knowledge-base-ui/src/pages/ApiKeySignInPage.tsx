import { useState } from 'react';
import type { LocalApiKeyAuthClient, LocalApiKeySignInResult } from '@radoslavirha/react-auth';
import { SignIn } from '@radoslavirha/react-ui-kit';
import { ApiKeyForm } from '../components/ApiKeyForm.js';

const MESSAGES: Record<Exclude<LocalApiKeySignInResult, 'accepted'>, string> = {
    rejected: 'This API key is not accepted.',
    forbidden: 'This API key is valid, but it has no access to the knowledge bases.',
    unreachable: 'The Knowledge Base API cannot be reached, so the key could not be checked.'
};

/**
 * What a visitor without an API key sees instead of the app. An accepted key signs the user in
 * through the provider, which takes this page away.
 */
export const ApiKeySignInPage = ({ client }: { client: LocalApiKeyAuthClient }) => {
    const [error, setError] = useState(() => client.wasRefused() ? 'Your API key is no longer accepted.' : undefined);
    const [pending, setPending] = useState(false);

    const signIn = async (key: string): Promise<void> => {
        setPending(true);
        const result = await client.signIn(key);
        setPending(false);
        setError(result === 'accepted' ? undefined : MESSAGES[result]);
    };

    return (
        <SignIn title="Knowledge Base">
            <ApiKeyForm error={error} pending={pending} onSubmit={key => void signIn(key)} />
        </SignIn>
    );
};
