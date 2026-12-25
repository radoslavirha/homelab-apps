import { useState } from 'react';
import { Alert, Button, PasswordInput, Stack } from '@mantine/core';

interface Props {
    /** Why the last key was not taken. */
    readonly error?: string;
    readonly pending: boolean;
    readonly onSubmit: (key: string) => void;
}

/**
 * A login form as password managers know one: a real form with a user name, a current password and
 * a submit button. The user name is fixed and hidden, since the key alone says who signs in.
 *
 * The typed key stays after a failure, and the form stays on the page until the key was accepted:
 * browsers take a form that goes away for a successful login and offer to save what was typed.
 */
export const ApiKeyForm = ({ error, pending, onSubmit }: Props) => {
    const [key, setKey] = useState('');

    return (
        <Stack
            component="form"
            w="100%"
            maw="20rem"
            ta="left"
            onSubmit={event => {
                event.preventDefault();
                onSubmit(key);
            }}
        >
            <input type="text" name="username" autoComplete="username" value="knowledge-base" readOnly hidden />
            <PasswordInput
                label="API key"
                name="password"
                autoComplete="current-password"
                required
                withAsterisk={false}
                value={key}
                onChange={event => setKey(event.target.value)}
            />
            {error !== undefined && <Alert color="red">{error}</Alert>}
            <Button type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</Button>
        </Stack>
    );
};
