import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConfigError } from './ConfigError.js';
import { UiProvider } from './UiProvider.js';

const GENERAL_TEXT = 'Unexpected error while starting the app.';

const show = (error: unknown, hint?: string) =>
    render(<UiProvider env="test"><ConfigError error={error} hint={hint} /></UiProvider>);

describe('<ConfigError />', () => {
    it('shows the message and the hint', () => {
        show(new Error('config.json: basePath is missing'), 'Add basePath to config.json.');

        expect(screen.getByText('config.json: basePath is missing')).toBeInTheDocument();
        expect(screen.getByText('Add basePath to config.json.')).toBeInTheDocument();
        expect(screen.queryByText(GENERAL_TEXT)).not.toBeInTheDocument();
    });

    it('shows a general text without a hint', () => {
        show(new Error('boom'));

        expect(screen.getByText('boom')).toBeInTheDocument();
        expect(screen.getByText(GENERAL_TEXT)).toBeInTheDocument();
    });

    it('shows markup in a message as text', () => {
        show('<img src="x">');

        expect(screen.getByText('<img src="x">')).toBeInTheDocument();
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
});
