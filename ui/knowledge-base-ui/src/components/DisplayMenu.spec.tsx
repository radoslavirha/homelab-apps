import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GraphFilter } from '../services/GraphFilter.js';
import { DisplayMenu } from './DisplayMenu.js';

describe('<DisplayMenu />', () => {
    it('switches the hidden nodes and the external links, and leaves the filters alone', async () => {
        const onChange = vi.fn();
        const initial = { ...GraphFilter.NONE, kb: 'development' };
        const Page = () => {
            const [value, setValue] = useState(initial);
            return (
                <DisplayMenu
                    value={value}
                    onChange={next => {
                        onChange(next);
                        setValue({ ...initial, ...next });
                    }}
                />
            );
        };
        render(<Page />);
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Display' }));
        expect(screen.getByLabelText('Show external links')).not.toBeChecked();
        await userEvent.click(screen.getByLabelText('Show knowledge bases without access'));
        await userEvent.click(screen.getByLabelText('Show external links'));
        await userEvent.keyboard('{Escape}');

        expect(onChange).toHaveBeenNthCalledWith(1, { ...initial, showHidden: false });
        expect(onChange).toHaveBeenNthCalledWith(2, { ...initial, showHidden: false, showExternal: true });
        expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    });
});
