import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SignInButton } from './SignInButton.js';
import { UiProvider } from './UiProvider.js';

const renderButton = (onSignIn: () => Promise<void>) => render(
    <UiProvider env="test"><SignInButton onSignIn={onSignIn} /></UiProvider>
);

const signIn = () => userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

describe('<SignInButton />', () => {
    it('starts the sign-in', async () => {
        const onSignIn = vi.fn(() => Promise.resolve());
        renderButton(onSignIn);

        await signIn();

        expect(onSignIn).toHaveBeenCalledOnce();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('says that the sign-in service cannot be reached', async () => {
        renderButton(() => Promise.reject(new TypeError('Failed to fetch')));

        await signIn();

        expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service. Try again.');
    });

    it('drops the message with the next try', async () => {
        renderButton(vi.fn(() => Promise.resolve()).mockRejectedValueOnce(new TypeError('Failed to fetch')));
        await signIn();
        expect(await screen.findByRole('alert')).toBeInTheDocument();

        await signIn();

        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
