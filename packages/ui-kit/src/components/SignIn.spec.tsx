import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SignIn } from './SignIn.js';
import { UiProvider } from './UiProvider.js';

describe('<SignIn />', () => {
    it('names the app and shows the way to sign in', () => {
        render(<UiProvider env="test"><SignIn title="My app"><button>Sign in</button></SignIn></UiProvider>);

        expect(screen.getByRole('heading', { name: 'My app' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    });
});
