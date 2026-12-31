import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMantineColorScheme } from '@mantine/core';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { GraphRenderer } from '../graph/GraphRenderer.js';
import type { GraphView } from '../model/GraphView.js';
import { GraphCanvas } from './GraphCanvas.js';

const fakeRenderer = () => {
    let tap: (nodeId: string | undefined) => void = () => undefined;
    const renderer = {
        mount: vi.fn(),
        setDark: vi.fn(),
        onNodeTap: vi.fn((handler: (nodeId: string | undefined) => void) => { tap = handler; }),
        render: vi.fn(),
        select: vi.fn(),
        highlight: vi.fn(),
        focus: vi.fn(),
        fit: vi.fn(),
        zoomIn: vi.fn(),
        zoomOut: vi.fn(),
        destroy: vi.fn()
    } satisfies GraphRenderer;
    return { renderer, tap: (nodeId: string | undefined) => tap(nodeId), create: () => renderer };
};

const view: GraphView = { kbs: ['development'], nodes: [{ id: 'a', kind: 'doc', kb: 'development' }], edges: [] };

const renderCanvas = (canvas: ReactElement) => render(canvas, { wrapper: ({ children }) => <UiProvider env="test">{children}</UiProvider> });

const DarkButton = () => {
    const { setColorScheme } = useMantineColorScheme();
    return <button type="button" onClick={() => setColorScheme('dark')}>Dark</button>;
};

afterEach(() => {
    window.localStorage.clear();
});

describe('<GraphCanvas />', () => {
    it('mounts the renderer into its element and draws the view', () => {
        const { renderer, create } = fakeRenderer();

        const { getByTestId } = renderCanvas(<GraphCanvas view={view} selectedId="a" onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.mount).toHaveBeenCalledWith(getByTestId('graph-canvas'));
        expect(renderer.render).toHaveBeenLastCalledWith(view);
        expect(renderer.select).toHaveBeenLastCalledWith('a');
    });

    it('redraws a new view and moves the selection', () => {
        const { renderer, create } = fakeRenderer();
        const { rerender } = renderCanvas(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);
        const next: GraphView = { kbs: [], nodes: [], edges: [] };

        rerender(<GraphCanvas view={next} onSelect={vi.fn()} createRenderer={create} />);
        rerender(<GraphCanvas view={next} selectedId="b" onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.render).toHaveBeenLastCalledWith(next);
        expect(renderer.select).toHaveBeenLastCalledWith('b');
        expect(renderer.mount).toHaveBeenCalledTimes(1);
    });

    it('passes the search matches and the focus request on', () => {
        const { renderer, create } = fakeRenderer();
        const matchedIds = new Set(['a']);
        const focus = { nodeId: 'a', request: 1 };

        const { rerender } = renderCanvas(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.highlight).toHaveBeenLastCalledWith(undefined);
        expect(renderer.focus).not.toHaveBeenCalled();

        rerender(<GraphCanvas view={view} matchedIds={matchedIds} focus={focus} onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.highlight).toHaveBeenLastCalledWith(matchedIds);
        expect(renderer.focus).toHaveBeenLastCalledWith(focus);
    });

    it('draws in the theme of the page, also after the reader changes it', async () => {
        const { renderer, create } = fakeRenderer();
        renderCanvas(<><GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} /><DarkButton /></>);
        expect(renderer.setDark).toHaveBeenLastCalledWith(false);

        await userEvent.click(screen.getByRole('button', { name: 'Dark' }));

        expect(renderer.setDark).toHaveBeenLastCalledWith(true);
        expect(renderer.mount).toHaveBeenCalledTimes(1);
    });

    it('passes taps to the latest onSelect', () => {
        const { tap, create } = fakeRenderer();
        const first = vi.fn();
        const latest = vi.fn();
        const { rerender } = renderCanvas(<GraphCanvas view={view} onSelect={first} createRenderer={create} />);
        rerender(<GraphCanvas view={view} onSelect={latest} createRenderer={create} />);

        tap('a');

        expect(first).not.toHaveBeenCalled();
        expect(latest).toHaveBeenCalledWith('a');
    });

    it('moves the view with its buttons', async () => {
        const { renderer, create } = fakeRenderer();
        const calls = () => [renderer.fit, renderer.zoomIn, renderer.zoomOut].map(spy => spy.mock.calls.length);
        renderCanvas(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);

        await userEvent.click(screen.getByRole('button', { name: 'Fit' }));
        expect(calls()).toEqual([1, 0, 0]);
        await userEvent.click(screen.getByRole('button', { name: 'Zoom in' }));
        expect(calls()).toEqual([1, 1, 0]);
        await userEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
        expect(calls()).toEqual([1, 1, 1]);
    });

    it('has no buttons when nothing is drawn', () => {
        const { create } = fakeRenderer();

        renderCanvas(<GraphCanvas view={{ kbs: [], nodes: [], edges: [] }} onSelect={vi.fn()} createRenderer={create} />);

        expect(screen.queryByRole('group', { name: 'Graph view' })).not.toBeInTheDocument();
    });

    it('destroys the renderer on unmount', () => {
        const { renderer, create } = fakeRenderer();
        const { unmount } = renderCanvas(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);

        unmount();

        expect(renderer.destroy).toHaveBeenCalledTimes(1);
    });
});
