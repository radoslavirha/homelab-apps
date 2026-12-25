import { useEffect, useState } from 'react';
import type React from 'react';
import { Alert, Loader } from '@mantine/core';

export type StatusVariant = 'loading' | 'ok' | 'error';

export interface StatusBarProps {
    readonly status: StatusVariant;
    readonly message: string;
}

const COLORS: Record<StatusVariant, string> = {
    loading: 'indigo',
    ok: 'green',
    error: 'red'
};

export const StatusBar = ({ status, message }: StatusBarProps): React.JSX.Element | null => {
    const [visible, setVisible] = useState(true);
    const [opacity, setOpacity] = useState(1);

    useEffect(() => {
        setVisible(true);
        setOpacity(1);

        if (status !== 'ok') {
            return;
        }

        const fadeOut = setTimeout(() => { setOpacity(0); }, 4000);
        const hide = setTimeout(() => { setVisible(false); }, 4700);

        return () => {
            clearTimeout(fadeOut);
            clearTimeout(hide);
        };
    }, [status, message]);

    if (!visible) {
        return null;
    }

    return (
        <Alert
            role={status === 'error' ? 'alert' : 'status'}
            color={COLORS[status]}
            icon={status === 'loading' ? <Loader size="xs" /> : undefined}
            p="xs"
            mb="md"
            style={{ opacity, transition: 'opacity 0.7s' }}
        >
            {message}
        </Alert>
    );
};
