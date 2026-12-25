import type React from 'react';
import { ActionIcon, Menu, useMantineColorScheme } from '@mantine/core';
import type { MantineColorScheme } from '@mantine/core';
import { CogIcon } from './CogIcon.js';

/** A signed-in user. Pass it only while someone is signed in. */
export interface AppSession {
    /** Left out when the app does not know who is signed in; the menu then says "Signed in". */
    readonly userName?: string | undefined;
    /** It rejects when the sign-in service cannot be reached; `AppShell` then says so. */
    readonly onLogout: () => Promise<void>;
}

export interface SettingsMenuProps {
    /** Left out on a sign-in page, and in an app or deployment without a login. */
    readonly session?: AppSession | undefined;
    /** The app's own settings, as items of Mantine's `Menu`. */
    readonly settings?: React.ReactNode;
}

/** The cog at the right end of the header: who is signed in, the app's settings, the theme and Log out. */
export const SettingsMenu = ({ session, settings }: SettingsMenuProps): React.JSX.Element => {
    const { colorScheme, setColorScheme } = useMantineColorScheme();

    return (
        // Captured: a canvas or a map can keep a press from reaching the document, and the menu would stay open.
        <Menu position="bottom-end" width={200} clickOutsideCapture>
            <Menu.Target>
                <ActionIcon variant="default" size="lg" aria-label="Settings">
                    <CogIcon />
                </ActionIcon>
            </Menu.Target>
            <Menu.Dropdown>
                {session !== undefined && (
                    <>
                        <Menu.Label>{session.userName ?? 'Signed in'}</Menu.Label>
                        <Menu.Divider />
                    </>
                )}
                {settings !== undefined && (
                    <>
                        {settings}
                        <Menu.Divider />
                    </>
                )}
                <Menu.Label>Theme</Menu.Label>
                <Menu.RadioGroup
                    value={colorScheme}
                    onChange={value => { setColorScheme(value as MantineColorScheme); }}
                >
                    <Menu.RadioItem value="auto">System</Menu.RadioItem>
                    <Menu.RadioItem value="light">Light</Menu.RadioItem>
                    <Menu.RadioItem value="dark">Dark</Menu.RadioItem>
                </Menu.RadioGroup>
                {session !== undefined && (
                    <>
                        <Menu.Divider />
                        <Menu.Item onClick={() => void session.onLogout()}>Log out</Menu.Item>
                    </>
                )}
            </Menu.Dropdown>
        </Menu>
    );
};
