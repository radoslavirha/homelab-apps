import type React from 'react';
import { MantineProvider, localStorageColorSchemeManager } from '@mantine/core';
import '@mantine/core/styles.css';
import { cssVariablesResolver, theme } from '../theme/theme.js';

export interface UiProviderProps {
    readonly children: React.ReactNode;
    /** `test` in specs: no transitions and no portals, which jsdom cannot follow. */
    readonly env?: 'default' | 'test';
}

/**
 * The inline script in the `index.html` of each UI reads the same key before the first paint. No app name in it on
 * purpose: the UIs under one host share the reader's choice.
 */
const colorSchemeManager = localStorageColorSchemeManager({ key: 'ui.theme' });

/** Look of every UI: Mantine with our theme settings, its stylesheet and the remembered light or dark choice. */
export const UiProvider = ({ children, env = 'default' }: UiProviderProps): React.JSX.Element => (
    <MantineProvider
        theme={theme}
        cssVariablesResolver={cssVariablesResolver}
        colorSchemeManager={colorSchemeManager}
        defaultColorScheme="auto"
        env={env}
    >
        {children}
    </MantineProvider>
);
