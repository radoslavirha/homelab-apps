import { useState } from 'react';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { Dropdown } from './Dropdown.js';

interface Props {
    value: GraphFilterValue;
    onChange: (next: GraphFilterValue) => void;
}

/** The switches of what the graph draws beside the documents. They narrow nothing, so they are not among the filters. */
export const DisplayMenu = ({ value, onChange }: Props) => {
    const [open, setOpen] = useState(false);

    return (
        <Dropdown
            label="Display"
            panelLabel="What the graph shows"
            className="display-menu"
            open={open}
            onToggle={() => setOpen(current => !current)}
            onClose={() => setOpen(false)}
        >
            <label>
                <input
                    type="checkbox"
                    checked={value.showHidden}
                    onChange={e => onChange({ ...value, showHidden: e.target.checked })}
                />
                Show knowledge bases without access
            </label>
            <label>
                <input
                    type="checkbox"
                    checked={value.showExternal}
                    onChange={e => onChange({ ...value, showExternal: e.target.checked })}
                />
                Show external links
            </label>
        </Dropdown>
    );
};
