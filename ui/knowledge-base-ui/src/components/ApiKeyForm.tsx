import { useState } from 'react';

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
        <form
            className="signin__form"
            onSubmit={event => {
                event.preventDefault();
                onSubmit(key);
            }}
        >
            <input className="signin__username" type="text" name="username" autoComplete="username" value="knowledge-base" readOnly />
            <label>
                API key
                <input
                    type="password"
                    name="password"
                    autoComplete="current-password"
                    required
                    value={key}
                    onChange={event => setKey(event.target.value)}
                />
            </label>
            {error !== undefined && <p role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={pending}>{pending ? 'Signing in…' : 'Sign in'}</button>
        </form>
    );
};
