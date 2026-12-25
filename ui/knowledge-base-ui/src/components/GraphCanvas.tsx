import { useEffect, useRef } from 'react';
import { useComputedColorScheme } from '@mantine/core';
import type { GraphRenderer } from '../graph/GraphRenderer.js';
import { ForceGraphRenderer } from '../graph/ForceGraphRenderer.js';
import type { FocusRequest } from '../model/FocusRequest.js';
import type { GraphView } from '../model/GraphView.js';
import { GraphControls } from './GraphControls.js';

interface Props {
    view: GraphView;
    selectedId?: string;
    /** The nodes a search found. */
    matchedIds?: ReadonlySet<string>;
    focus?: FocusRequest;
    /** Called with a node's id when one is tapped, and with `undefined` on the background. */
    onSelect: (nodeId: string | undefined) => void;
    createRenderer?: () => GraphRenderer;
}

/** The drawn graph with the buttons that move its view. The renderer lives as long as the component; a new view redraws it. */
export const GraphCanvas = ({ view, selectedId, matchedIds, focus, onSelect, createRenderer = () => new ForceGraphRenderer() }: Props) => {
    const dark = useComputedColorScheme('light', { getInitialValueInEffect: false }) === 'dark';
    const container = useRef<HTMLDivElement>(null);
    const renderer = useRef<GraphRenderer>(undefined);
    const latestSelect = useRef(onSelect);
    latestSelect.current = onSelect;
    const latestSelected = useRef(selectedId);
    latestSelected.current = selectedId;
    // The default factory is new on every render, so no effect may depend on it.
    const initialCreate = useRef(createRenderer);

    useEffect(() => {
        if (container.current === null) return undefined;
        const created = initialCreate.current();
        created.mount(container.current);
        created.onNodeTap(nodeId => latestSelect.current(nodeId));
        renderer.current = created;
        return () => {
            created.destroy();
            renderer.current = undefined;
        };
    }, []);

    useEffect(() => {
        renderer.current?.setDark(dark);
    }, [dark]);

    useEffect(() => {
        renderer.current?.render(view);
        renderer.current?.select(latestSelected.current);
    }, [view]);

    useEffect(() => {
        renderer.current?.select(selectedId);
    }, [selectedId]);

    useEffect(() => {
        renderer.current?.highlight(matchedIds);
    }, [matchedIds]);

    // After the view's effect, so a node the same change brought in is already there.
    useEffect(() => {
        if (focus !== undefined) renderer.current?.focus(focus);
    }, [focus]);

    return (
        <div className="graph-canvas">
            <div ref={container} className="graph-canvas__drawing" data-testid="graph-canvas" />
            {view.nodes.length > 0 && (
                <GraphControls
                    onZoomIn={() => renderer.current?.zoomIn()}
                    onZoomOut={() => renderer.current?.zoomOut()}
                    onFit={() => renderer.current?.fit()}
                />
            )}
        </div>
    );
};
