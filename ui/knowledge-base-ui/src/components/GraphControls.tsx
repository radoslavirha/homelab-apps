import { Button } from '@mantine/core';

interface Props {
    onZoomIn: () => void;
    onZoomOut: () => void;
    onFit: () => void;
}

/** The buttons that move the view of the graph, over its corner. */
export const GraphControls = ({ onZoomIn, onZoomOut, onFit }: Props) => (
    <Button.Group className="graph-controls" aria-label="Graph view">
        <Button variant="default" size="xs" aria-label="Zoom out" onClick={onZoomOut}>−</Button>
        <Button variant="default" size="xs" aria-label="Zoom in" onClick={onZoomIn}>+</Button>
        <Button variant="default" size="xs" onClick={onFit}>Fit</Button>
    </Button.Group>
);
