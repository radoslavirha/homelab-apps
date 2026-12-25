import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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

    describe('Log out', () => {
        const unreachable = () => Promise.reject(new TypeError('Failed to fetch'));

        const logOut = async () => {
            await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
            await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
        };

        it('says nothing when it works', async () => {
            const onLogout = vi.fn(() => Promise.resolve());
            renderShell({ session: { onLogout } });

            await logOut();

            expect(onLogout).toHaveBeenCalledOnce();
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });

        it('says above the page that the sign-in service cannot be reached', async () => {
            renderShell({ session: { onLogout: unreachable } });

            await logOut();

            expect(await within(screen.getByRole('main')).findByRole('alert'))
                .toHaveTextContent('Could not reach the sign-in service. You may still be signed in.');
        });

        it('goes on saying so when the session is gone', async () => {
            const Shell = () => {
                const [signedIn, setSignedIn] = useState(true);
                const onLogout = () => {
                    setSignedIn(false);
                    return unreachable();
                };

                return <AppShell headerLeft="My app" session={signedIn ? { onLogout } : undefined}>page content</AppShell>;
            };
            render(<UiProvider env="test"><Shell /></UiProvider>);

            await logOut();

            expect(await screen.findByRole('alert')).toHaveTextContent('You may still be signed in');
            await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
            expect(screen.queryByRole('menuitem', { name: 'Log out' })).not.toBeInTheDocument();
        });

        it('drops the message with the next try', async () => {
            renderShell({ session: { onLogout: vi.fn(() => Promise.resolve()).mockImplementationOnce(unreachable) } });
            await logOut();
            expect(await screen.findByRole('alert')).toBeInTheDocument();

            await logOut();

            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
        });
    });
});
