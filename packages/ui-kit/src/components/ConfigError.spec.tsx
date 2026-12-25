import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RuntimeConfigError } from '@radoslavirha/ui-runtime';
import { ConfigError } from './ConfigError.js';
import { UiProvider } from './UiProvider.js';

const show = (error: unknown) => render(<UiProvider env="test"><ConfigError error={error} /></UiProvider>);

describe('<ConfigError />', () => {
    it.each([
        ['not-found', /mount it as a ConfigMap/],
        ['not-json', /before the SPA catch-all/],
        ['invalid', /does not match the schema/],
        ['network', /never completed/]
    ] as const)('shows the message and what to do about it when %s', (reason, hint) => {
        show(new RuntimeConfigError(reason, 'config.json: basePath is missing'));

        expect(screen.getByText('config.json: basePath is missing')).toBeInTheDocument();
        expect(screen.getByText(hint)).toBeInTheDocument();
    });

    it('shows an error that is not about the configuration', () => {
        show(new Error('boom'));

        expect(screen.getByText('boom')).toBeInTheDocument();
        expect(screen.getByText('Unexpected error while starting the app.')).toBeInTheDocument();
    });

    it('shows markup in a message as text', () => {
        show('<img src="x">');

        expect(screen.getByText('<img src="x">')).toBeInTheDocument();
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
    });
});
