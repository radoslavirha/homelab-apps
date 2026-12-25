import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Menu } from '@mantine/core';
import { SettingsMenu } from './SettingsMenu.js';
import type { SettingsMenuProps } from './SettingsMenu.js';
import { UiProvider } from './UiProvider.js';

const openMenu = async (props: SettingsMenuProps = {}) => {
    render(<UiProvider env="test"><SettingsMenu {...props} /></UiProvider>);
    await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
};

describe('<SettingsMenu />', () => {
    afterEach(() => {
        window.localStorage.clear();
    });

    describe('session', () => {
        it('shows the name and Log out when the name is known', async () => {
            await openMenu({ session: { userName: 'jdoe', onLogout: vi.fn() } });

            expect(screen.getByText('jdoe')).toBeInTheDocument();
            expect(screen.queryByText('Signed in')).not.toBeInTheDocument();
            expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
        });

        it('says "Signed in" and still offers Log out when the name is not known', async () => {
            await openMenu({ session: { onLogout: vi.fn() } });

            expect(screen.getByText('Signed in')).toBeInTheDocument();
            expect(screen.getByRole('menuitem', { name: 'Log out' })).toBeInTheDocument();
        });

        it('shows neither without a session', async () => {
            await openMenu();

            expect(screen.queryByText('Signed in')).not.toBeInTheDocument();
            expect(screen.queryByRole('menuitem', { name: 'Log out' })).not.toBeInTheDocument();
            expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeInTheDocument();
        });

        it('logs out', async () => {
            const onLogout = vi.fn();
            await openMenu({ session: { userName: 'jdoe', onLogout } });

            await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

            expect(onLogout).toHaveBeenCalledOnce();
        });
    });

    it('closes on a press beside it, also on something that keeps its presses to itself', async () => {
        render(<UiProvider env="test"><SettingsMenu /><p>Canvas</p></UiProvider>);
        const canvas = screen.getByText('Canvas');
        for (const type of ['mousedown', 'touchstart']) canvas.addEventListener(type, event => event.stopPropagation());
        await userEvent.click(screen.getByRole('button', { name: 'Settings' }));
        expect(screen.getByRole('menu')).toBeInTheDocument();

        await userEvent.click(canvas);

        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });

    describe('theme', () => {
        it('follows the system until the reader chooses', async () => {
            await openMenu();

            expect(screen.getByRole('menuitemradio', { name: 'System' })).toBeChecked();
            expect(window.localStorage.getItem('ui.theme')).toBeNull();
        });

        it('applies and remembers the choice', async () => {
            await openMenu();

            await userEvent.click(screen.getByRole('menuitemradio', { name: 'Dark' }));

            expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark');
            expect(window.localStorage.getItem('ui.theme')).toBe('dark');
            expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeChecked();
        });
    });

    it('shows the settings of the app', async () => {
        await openMenu({ settings: <Menu.Item>Units</Menu.Item> });

        expect(screen.getByRole('menuitem', { name: 'Units' })).toBeInTheDocument();
    });

    it('is usable with the keyboard alone and gives the focus back to the cog', async () => {
        await openMenu();
        await userEvent.keyboard('{Escape}');

        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Settings' })).toHaveFocus();
    });
});
