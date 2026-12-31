import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import { ApiKeyForm } from './ApiKeyForm.js';

describe('<ApiKeyForm />', () => {
    it('submits the typed key with Enter and keeps it in the field', async () => {
        expect.assertions(2);
        const onSubmit = vi.fn();
        render(<UiProvider env="test"><ApiKeyForm pending={false} onSubmit={onSubmit} /></UiProvider>);

        await userEvent.type(screen.getByLabelText('API key'), 'key-1{Enter}');

        expect(onSubmit).toHaveBeenCalledExactlyOnceWith('key-1');
        expect(screen.getByLabelText('API key')).toHaveValue('key-1');
    });

    it('submits nothing without a key', async () => {
        expect.assertions(1);
        const onSubmit = vi.fn();
        render(<UiProvider env="test"><ApiKeyForm pending={false} onSubmit={onSubmit} /></UiProvider>);

        await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));

        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('has the fields a password manager looks for', () => {
        expect.assertions(3);
        const { container } = render(<UiProvider env="test"><ApiKeyForm pending={false} onSubmit={vi.fn()} /></UiProvider>);

        expect(screen.getByLabelText('API key')).toHaveAttribute('autocomplete', 'current-password');
        expect(screen.getByLabelText('API key')).toHaveAttribute('type', 'password');
        expect(container.querySelector('form input[autocomplete="username"]')).toHaveValue('knowledge-base');
    });

    it('shows the error, and takes no second submit while the first is pending', () => {
        expect.assertions(2);
        render(<UiProvider env="test"><ApiKeyForm error="Not accepted." pending onSubmit={vi.fn()} /></UiProvider>);

        expect(screen.getByRole('alert')).toHaveTextContent('Not accepted.');
        expect(screen.getByRole('button', { name: 'Signing in…' })).toBeDisabled();
    });
});
