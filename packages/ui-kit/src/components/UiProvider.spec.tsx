import { afterEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { UiProvider } from './UiProvider.js';

describe('<UiProvider />', () => {
    afterEach(() => {
        window.localStorage.clear();
    });

    it('applies the remembered theme', () => {
        window.localStorage.setItem('ui.theme', 'dark');

        render(<UiProvider env="test"><p>content</p></UiProvider>);

        expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark');
    });

    it('follows the system when nothing is remembered', () => {
        render(<UiProvider env="test"><p>content</p></UiProvider>);

        expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'light');
    });
});
