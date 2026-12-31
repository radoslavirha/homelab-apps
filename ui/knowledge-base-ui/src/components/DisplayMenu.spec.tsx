import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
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
        render(<UiProvider env="test"><Page /></UiProvider>);
        expect(screen.queryByRole('menuitemcheckbox')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Display' }));
        expect(screen.getByRole('menuitemcheckbox', { name: 'Show external links' })).not.toBeChecked();
        await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show knowledge bases without access' }));
        await userEvent.click(screen.getByRole('menuitemcheckbox', { name: 'Show external links' }));
        await userEvent.keyboard('{Escape}');

        expect(onChange).toHaveBeenNthCalledWith(1, { ...initial, showHidden: false });
        expect(onChange).toHaveBeenNthCalledWith(2, { ...initial, showHidden: false, showExternal: true });
        expect(screen.queryByRole('menuitemcheckbox')).not.toBeInTheDocument();
    });

    it('closes on a press on the graph, which keeps its presses to itself', async () => {
        render(
            <UiProvider env="test">
                <DisplayMenu value={GraphFilter.NONE} onChange={vi.fn()} />
                <p>Graph</p>
            </UiProvider>
        );
        const graph = screen.getByText('Graph');
        for (const type of ['mousedown', 'touchstart']) graph.addEventListener(type, event => event.stopPropagation());

        await userEvent.click(screen.getByRole('button', { name: 'Display' }));
        expect(screen.getByRole('menu')).toBeInTheDocument();
        await userEvent.click(graph);

        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    });
});
