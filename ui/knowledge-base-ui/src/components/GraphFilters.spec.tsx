import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilters } from './GraphFilters.js';

const options = {
    kbs: ['development', 'homelab'],
    facets: [
        { source: 'metadata' as const, key: 'type', distinct: 2, values: ['spec', 'note'] },
        { source: 'computed' as const, key: 'area', distinct: 1, values: ['specs'] }
    ]
};

const setup = (value: GraphFilterValue = { facets: [], showHidden: true, showExternal: false }, around?: string) => {
    const handlers = { onChange: vi.fn(), onDepthChange: vi.fn(), onClearAround: vi.fn() };
    render(<GraphFilters options={options} value={value} around={around} depth={2} {...handlers} />);
    return handlers;
};

describe('<GraphFilters />', () => {
    it('sets and clears the knowledge base and a facet per listed key', async () => {
        expect.assertions(4);
        const { onChange } = setup({ kb: 'homelab', facets: [], showHidden: true, showExternal: false });

        await userEvent.selectOptions(screen.getByLabelText('Knowledge base'), '');
        await userEvent.selectOptions(screen.getByLabelText('area'), 'specs');
        await userEvent.selectOptions(screen.getByLabelText('type'), 'note');

        expect(onChange).toHaveBeenNthCalledWith(1, { kb: undefined, facets: [], showHidden: true, showExternal: false });
        expect(onChange).toHaveBeenNthCalledWith(2, { kb: 'homelab', facets: [{ source: 'computed', key: 'area', values: ['specs'] }], showHidden: true, showExternal: false });
        expect(onChange).toHaveBeenNthCalledWith(3, { kb: 'homelab', facets: [{ source: 'metadata', key: 'type', values: ['note'] }], showHidden: true, showExternal: false });
        expect(screen.getByRole('option', { name: 'development' })).toBeInTheDocument();
    });

    it('clears a facet with the empty option', async () => {
        expect.assertions(1);
        const { onChange } = setup({ facets: [{ source: 'metadata', key: 'type', values: ['spec'] }], showHidden: true, showExternal: false });

        await userEvent.selectOptions(screen.getByLabelText('type'), '');

        expect(onChange).toHaveBeenCalledWith({ facets: [], showHidden: true, showExternal: false });
    });

    it('toggles the hidden nodes', async () => {
        expect.assertions(1);
        const { onChange } = setup();

        await userEvent.click(screen.getByLabelText('Show knowledge bases without access'));

        expect(onChange).toHaveBeenCalledWith({ facets: [], showHidden: false, showExternal: false });
    });

    it('toggles the external links, off by default', async () => {
        expect.assertions(2);
        const { onChange } = setup();
        const toggle = screen.getByLabelText('Show external links');

        expect(toggle).not.toBeChecked();
        await userEvent.click(toggle);

        expect(onChange).toHaveBeenCalledWith({ facets: [], showHidden: true, showExternal: true });
    });

    it('offers depth and the way back only around a node', async () => {
        expect.assertions(3);
        const { onDepthChange, onClearAround } = setup({ facets: [], showHidden: true, showExternal: false }, 'kb:development/a.md');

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
