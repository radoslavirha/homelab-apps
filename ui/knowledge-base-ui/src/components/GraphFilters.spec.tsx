import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from '../services/GraphFilter.js';
import { GraphFilters } from './GraphFilters.js';

const options: GraphFilterOptions = {
    kbs: ['development', 'homelab'],
    facets: [
        { source: 'metadata', key: 'type', distinct: 3, values: ['spec', 'note', 'plan'] },
        { source: 'computed', key: 'area', distinct: 1, values: ['specs'] }
    ]
};

const typeIs = (...values: string[]): GraphFilterValue => ({ ...GraphFilter.NONE, facets: [{ source: 'metadata', key: 'type', values }] });

/** Renders the filters as the page does: a change comes back as the next value. */
const setup = (initial: GraphFilterValue = GraphFilter.NONE, around?: string, offered: GraphFilterOptions = options) => {
    const handlers = { onChange: vi.fn(), onDepthChange: vi.fn(), onClearAround: vi.fn() };
    const Page = () => {
        const [value, setValue] = useState(initial);
        return (
            <>
                <GraphFilters
                    options={offered}
                    value={value}
                    around={around}
                    depth={2}
                    {...handlers}
                    onChange={next => {
                        handlers.onChange(next);
                        setValue(next);
                    }}
                />
                <button type="button">Elsewhere</button>
            </>
        );
    };
    render(<UiProvider env="test"><Page /></UiProvider>);
    return handlers;
};

const button = (name: string | RegExp) => screen.getByRole('button', { name });
const field = (name: string) => screen.getByRole('menuitem', { name });
const facetValue = (name: string) => screen.getByRole('menuitemcheckbox', { name });

describe('<GraphFilters />', () => {
    it('shows only the knowledge base and the menus while nothing is filtered', () => {
        setup();

        expect(screen.getByRole('combobox', { name: 'Knowledge base' })).toHaveValue('');
        expect(screen.getAllByRole('button').map(({ textContent }) => textContent)).toEqual(['+ Filter', 'Elsewhere']);
    });

    it('sets and clears the knowledge base', async () => {
        const { onChange } = setup();

        await userEvent.selectOptions(screen.getByLabelText('Knowledge base'), 'homelab');
        await userEvent.selectOptions(screen.getByLabelText('Knowledge base'), '');

        expect(onChange).toHaveBeenNthCalledWith(1, { ...GraphFilter.NONE, kb: 'homelab' });
        expect(onChange).toHaveBeenNthCalledWith(2, { ...GraphFilter.NONE, kb: undefined });
    });

    it('adds a filter and picks several of its values', async () => {
        const { onChange } = setup();

        await userEvent.click(button('+ Filter'));
        await userEvent.click(field('type'));
        await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
        expect(onChange).not.toHaveBeenCalled();
        await userEvent.click(facetValue('spec'));
        await userEvent.click(facetValue('note'));

        expect(onChange).toHaveBeenLastCalledWith(typeIs('spec', 'note'));
        expect(button('type: spec, note')).toHaveAttribute('aria-expanded', 'true');
    });

    it('offers only the fields not in use yet', async () => {
        setup(typeIs('spec'));

        await userEvent.click(button('+ Filter'));

        expect(field('area')).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'type' })).not.toBeInTheDocument();
    });

    it('has nothing to add once every field is in use', () => {
        setup({ ...GraphFilter.NONE, facets: [...typeIs('spec').facets, { source: 'computed', key: 'area', values: ['specs'] }] });
        expect(screen.queryByRole('button', { name: '+ Filter' })).not.toBeInTheDocument();
    });

    it('keeps an added filter without a value until it is removed', async () => {
        const { onChange } = setup();

        await userEvent.click(button('+ Filter'));
        await userEvent.click(field('type'));
        await userEvent.click(button('Elsewhere'));
        expect(button('type: any')).toHaveAttribute('aria-expanded', 'false');
        await userEvent.click(button('Remove filter type'));

        expect(screen.queryByRole('button', { name: /^type/ })).not.toBeInTheDocument();
        expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps a filter whose last value is unticked, and clears it with the others', async () => {
        const { onChange } = setup(typeIs('spec'));

        await userEvent.click(button('type: spec'));
        await userEvent.click(facetValue('spec'));
        await userEvent.keyboard('{Escape}');
        expect(button('type: any')).toBeInTheDocument();
        await userEvent.click(button('Clear filters'));

        expect(screen.queryByRole('button', { name: /^type/ })).not.toBeInTheDocument();
        expect(onChange).toHaveBeenCalledExactlyOnceWith(GraphFilter.NONE);
    });

    it('unticks a value, and counts the values it has no room for', async () => {
        const { onChange } = setup(typeIs('spec', 'note', 'plan'));

        await userEvent.click(button('type: 3 values'));
        await userEvent.click(facetValue('note'));

        expect(onChange).toHaveBeenCalledWith(typeIs('spec', 'plan'));
    });

    it('removes one filter, or all of them but the knowledge base', async () => {
        const area = { source: 'computed' as const, key: 'area', values: ['specs'] };
        const { onChange } = setup({ ...typeIs('spec'), kb: 'homelab', facets: [...typeIs('spec').facets, area] });

        await userEvent.click(button('Remove filter type'));
        expect(onChange).toHaveBeenLastCalledWith({ ...GraphFilter.NONE, kb: 'homelab', facets: [area] });
        await userEvent.click(button('Clear filters'));

        expect(onChange).toHaveBeenLastCalledWith({ ...GraphFilter.NONE, kb: 'homelab' });
        expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    });

    it('names the source of a key both sources have', async () => {
        setup(GraphFilter.NONE, undefined, { kbs: [], facets: [...options.facets, { source: 'computed', key: 'type', distinct: 1, values: ['x'] }] });

        await userEvent.click(button('+ Filter'));

        expect(field('type (metadata)')).toBeInTheDocument();
        expect(field('type (computed)')).toBeInTheDocument();
    });

    it('closes a menu with Escape, a second press and another menu', async () => {
        setup(typeIs('spec'));
        const pill = button('type: spec');

        await userEvent.click(pill);
        await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        expect(pill).toHaveAttribute('aria-expanded', 'false');
        await waitFor(() => expect(pill).toHaveFocus());

        await userEvent.click(pill);
        await userEvent.click(pill);
        expect(pill).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(pill);
        await userEvent.click(button('+ Filter'));
        expect(pill).toHaveAttribute('aria-expanded', 'false');
        expect(button('+ Filter')).toHaveAttribute('aria-expanded', 'true');
    });

    it('gives the focus to the pill of an added filter once its values close', async () => {
        setup();

        await userEvent.click(button('+ Filter'));
        await userEvent.click(field('type'));
        await waitFor(() => expect(screen.getByRole('menu')).toHaveFocus());
        await userEvent.keyboard('{Escape}');

        await waitFor(() => expect(button('type: any')).toHaveFocus());
    });

    it('offers depth and the way back only around a node', async () => {
        expect.assertions(3);
        const { onDepthChange, onClearAround } = setup(GraphFilter.NONE, 'kb:development/a.md');

        await userEvent.selectOptions(screen.getByLabelText(/Depth around/), '3');
        await userEvent.click(screen.getByRole('button', { name: 'Whole graph' }));

        expect(onDepthChange).toHaveBeenCalledWith(3);
        expect(onClearAround).toHaveBeenCalledTimes(1);
        expect(screen.getByText('kb:development/a.md')).toBeInTheDocument();
    });

    it('has no depth without a node to centre on', () => {
        setup();
        expect(screen.queryByLabelText(/Depth around/)).not.toBeInTheDocument();
    });
});
