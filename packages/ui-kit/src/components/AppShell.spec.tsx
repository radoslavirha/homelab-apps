import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Menu } from '@mantine/core';
import { AppShell } from './AppShell.js';
import type { AppShellProps } from './AppShell.js';
import { UiProvider } from './UiProvider.js';

const renderShell = (props: Partial<AppShellProps> = {}) => render(
    <UiProvider env="test">
        <AppShell headerLeft={<span>My app</span>} {...props}>
            <p>page content</p>
        </AppShell>
    </UiProvider>
);

describe('<AppShell />', () => {
    it('renders both sides of the header', () => {
        renderShell({ headerRight: <nav>Nav</nav> });

        const header = screen.getByRole('banner');
        expect(header).toHaveTextContent('My app');
        expect(header).toHaveTextContent('Nav');
    });

    it.each(['scroll', 'fill'] as const)('renders the page inside main with the layout %s', layout => {
        renderShell({ layout });

        expect(screen.getByRole('main')).toHaveTextContent('page content');
    });

    it('makes the page as tall as the window with the layout fill', () => {
        renderShell({ layout: 'fill' });

        expect(screen.getByRole('main')).toHaveStyle({ height: `${window.innerHeight}px` });
    });

    it('passes the session and the settings of the app to the menu', async () => {
        renderShell({ session: { userName: 'jdoe', onLogout: vi.fn() }, settings: <Menu.Item>Units</Menu.Item> });

        await userEvent.click(screen.getByRole('button', { name: 'Settings' }));

        expect(screen.getByText('jdoe')).toBeInTheDocument();
        expect(screen.getByRole('menuitem', { name: 'Units' })).toBeInTheDocument();
    });
});
