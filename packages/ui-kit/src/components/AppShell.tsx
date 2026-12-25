import { useState } from 'react';
import type React from 'react';
import { Group, AppShell as MantineAppShell } from '@mantine/core';
import { SettingsMenu } from './SettingsMenu.js';
import type { AppSession } from './SettingsMenu.js';
import { StatusBar } from './StatusBar.js';

export interface AppShellProps {
    readonly headerLeft: React.ReactNode;
    readonly headerRight?: React.ReactNode;
    /** Who is signed in. Left out on a sign-in page, and in an app or deployment without a login. */
    readonly session?: AppSession | undefined;
    /** The app's own settings, shown in the menu of the cog as items of Mantine's `Menu`. */
    readonly settings?: React.ReactNode;
    /**
     * `scroll`: the page grows with its content. `fill`: the page is as tall as the window and lays its content out
     * in a column, for a canvas or a map.
     */
    readonly layout?: 'scroll' | 'fill';
    readonly children: React.ReactNode;
}

const HEADER_HEIGHT = 56;

export const AppShell = (
    { headerLeft, headerRight, session, settings, layout = 'scroll', children }: AppShellProps
): React.JSX.Element => {
    // Held here and not in the menu: a log out drops the local user before it redirects, so the session can be gone by the
    // time it fails.
    const [logoutFailed, setLogoutFailed] = useState(false);

    const logOut = async ({ onLogout }: AppSession): Promise<void> => {
        setLogoutFailed(false);
        try {
            await onLogout();
        } catch {
            setLogoutFailed(true);
        }
    };

    return (
        <MantineAppShell header={{ height: HEADER_HEIGHT }} padding="md">
            <MantineAppShell.Header>
                <Group h="100%" px="md" gap="md" wrap="nowrap" justify="space-between">
                    {headerLeft}
                    <Group gap="xs" wrap="nowrap" justify="flex-end" flex={1} miw={0}>
                        {headerRight}
                        <SettingsMenu
                            session={session && { ...session, onLogout: () => logOut(session) }}
                            settings={settings}
                        />
                    </Group>
                </Group>
            </MantineAppShell.Header>
            <MantineAppShell.Main
                {...(layout === 'fill' && { h: '100dvh', display: 'flex', style: { flexDirection: 'column', overflow: 'auto' } })}
            >
                {logoutFailed && (
                    <StatusBar status="error" message="Could not reach the sign-in service. You may still be signed in." />
                )}
                {children}
            </MantineAppShell.Main>
        </MantineAppShell>
    );
};
