import type { Facet } from '../model/Facet.js';
import { Dropdown } from './Dropdown.js';

interface Props {
    facet: Facet;
    /** The facet's name on the page. */
    label: string;
    /** The picked values; none while the filter was only just added. */
    values: readonly string[];
    open: boolean;
    onToggle: () => void;
    onClose: () => void;
    onChange: (values: string[]) => void;
    onRemove: () => void;
}

/** More picked values than this are counted, not listed. */
const LISTED = 2;

/** One filter in use: what it lets through, its values to tick under it, and a button that removes it. */
export const FacetPill = ({ facet, label, values, open, onToggle, onClose, onChange, onRemove }: Props) => {
    const summary = values.length > LISTED ? `${values.length} values` : values.join(', ');

    return (
        <div className="filter-pill">
            <Dropdown
                label={<span className="filter-pill__text" title={values.join(', ')}>{label}: {values.length === 0 ? 'any' : summary}</span>}
                panelLabel={`Values of ${label}`}
                open={open}
                onToggle={onToggle}
                onClose={onClose}
            >
                {facet.values?.map(value => (
                    <label key={value}>
                        <input
                            type="checkbox"
                            checked={values.includes(value)}
                            onChange={e => onChange(e.target.checked ? [...values, value] : values.filter(other => other !== value))}
                        />
                        {value}
                    </label>
                ))}
            </Dropdown>
            <button type="button" className="btn btn--ghost btn--sm" aria-label={`Remove filter ${label}`} onClick={onRemove}>×</button>
        </div>
    );
};
