import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import type { GraphRenderer } from '../graph/GraphRenderer.js';
import type { GraphView } from '../model/GraphView.js';
import { GraphCanvas } from './GraphCanvas.js';

const fakeRenderer = () => {
    let tap: (nodeId: string | undefined) => void = () => undefined;
    const renderer = {
        mount: vi.fn(),
        onNodeTap: vi.fn((handler: (nodeId: string | undefined) => void) => { tap = handler; }),
        render: vi.fn(),
        select: vi.fn(),
        highlight: vi.fn(),
        focus: vi.fn(),
        destroy: vi.fn()
    } satisfies GraphRenderer;
    return { renderer, tap: (nodeId: string | undefined) => tap(nodeId), create: () => renderer };
};

const view: GraphView = { kbs: ['development'], nodes: [{ id: 'a', kind: 'doc', kb: 'development' }], edges: [] };

describe('<GraphCanvas />', () => {
    it('mounts the renderer into its element and draws the view', () => {
        const { renderer, create } = fakeRenderer();

        const { getByTestId } = render(<GraphCanvas view={view} selectedId="a" onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.mount).toHaveBeenCalledWith(getByTestId('graph-canvas'));
        expect(renderer.render).toHaveBeenLastCalledWith(view);
        expect(renderer.select).toHaveBeenLastCalledWith('a');
    });

    it('redraws a new view and moves the selection', () => {
        const { renderer, create } = fakeRenderer();
        const { rerender } = render(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);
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

        const { rerender } = render(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.highlight).toHaveBeenLastCalledWith(undefined);
        expect(renderer.focus).not.toHaveBeenCalled();

        rerender(<GraphCanvas view={view} matchedIds={matchedIds} focus={focus} onSelect={vi.fn()} createRenderer={create} />);

        expect(renderer.highlight).toHaveBeenLastCalledWith(matchedIds);
        expect(renderer.focus).toHaveBeenLastCalledWith(focus);
    });

    it('passes taps to the latest onSelect', () => {
        const { tap, create } = fakeRenderer();
        const first = vi.fn();
        const latest = vi.fn();
        const { rerender } = render(<GraphCanvas view={view} onSelect={first} createRenderer={create} />);
        rerender(<GraphCanvas view={view} onSelect={latest} createRenderer={create} />);

        tap('a');

        expect(first).not.toHaveBeenCalled();
        expect(latest).toHaveBeenCalledWith('a');
    });

    it('destroys the renderer on unmount', () => {
        const { renderer, create } = fakeRenderer();
        const { unmount } = render(<GraphCanvas view={view} onSelect={vi.fn()} createRenderer={create} />);

        unmount();

        expect(renderer.destroy).toHaveBeenCalledTimes(1);
    });
});
