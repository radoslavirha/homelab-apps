import { Button, Menu } from '@mantine/core';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';

interface Props {
    value: GraphFilterValue;
    onChange: (next: GraphFilterValue) => void;
}

/** The switches of what the graph draws beside the documents. They narrow nothing, so they are not among the filters. */
export const DisplayMenu = ({ value, onChange }: Props) => (
    // Captured: the graph keeps a press from reaching the document, and the menu would stay open.
    <Menu position="bottom-end" clickOutsideCapture>
        <Menu.Target>
            <Button variant="default" size="xs">Display</Button>
        </Menu.Target>
        <Menu.Dropdown maw="90vw">
            <Menu.Label>What the graph shows</Menu.Label>
            <Menu.CheckboxItem checked={value.showHidden} onChange={showHidden => onChange({ ...value, showHidden })}>
                Show knowledge bases without access
            </Menu.CheckboxItem>
            <Menu.CheckboxItem checked={value.showExternal} onChange={showExternal => onChange({ ...value, showExternal })}>
                Show external links
            </Menu.CheckboxItem>
        </Menu.Dropdown>
    </Menu>
);
