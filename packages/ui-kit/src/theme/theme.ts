import { createTheme } from '@mantine/core';
import type { CSSVariablesResolver } from '@mantine/core';

/**
 * Mantine's default look, apart from what readable text needs: WCAG AA asks for a contrast of 4.5, and Mantine's
 * shade 6 gives white text on a filled button, or a link on the page, only about 3.3.
 */
export const theme = createTheme({
    primaryColor: 'indigo',
    primaryShade: 8
});

/** Grey text, placeholders and the red of a field: other shades than Mantine's, for the same contrast of 4.5. */
export const cssVariablesResolver: CSSVariablesResolver = () => ({
    variables: {},
    light: {
        '--mantine-color-dimmed': 'var(--mantine-color-gray-7)',
        '--mantine-color-placeholder': 'var(--mantine-color-gray-7)',
        '--mantine-color-error': 'var(--mantine-color-red-9)'
    },
    dark: {
        '--mantine-color-dimmed': 'var(--mantine-color-dark-1)',
        '--mantine-color-placeholder': 'var(--mantine-color-dark-1)',
        '--mantine-color-error': 'var(--mantine-color-red-5)'
    }
});
