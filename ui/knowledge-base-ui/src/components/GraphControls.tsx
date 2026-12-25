interface Props {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFit: () => void;
}

/** The buttons that move the view of the graph, over its corner. */
export const GraphControls = ({ onZoomIn, onZoomOut, onFit }: Props) => (
    <div className="graph-controls" role="group" aria-label="Graph view">
        <button type="button" className="btn btn--ghost btn--sm" aria-label="Zoom out" onClick={onZoomOut}>−</button>
        <button type="button" className="btn btn--ghost btn--sm" aria-label="Zoom in" onClick={onZoomIn}>+</button>
        <button type="button" className="btn btn--ghost btn--sm" onClick={onFit}>Fit</button>
    </div>
);
