import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from '../services/GraphFilter.js';

interface Props {
    options: GraphFilterOptions;
    value: GraphFilterValue;
    onChange: (next: GraphFilterValue) => void;
    /** The node the graph is narrowed around, when it is. */
    around?: string;
    depth: number;
    onDepthChange: (depth: number) => void;
    onClearAround: () => void;
}

/** The depths the graph endpoint accepts. */
const DEPTHS = [1, 2, 3];

const graphFilter = new GraphFilter();

export const GraphFilters = ({ options, value, onChange, around, depth, onDepthChange, onClearAround }: Props) => (
    <fieldset className="filters">
        <legend>Filters</legend>
        <label>
            Knowledge base
            <select value={value.kb ?? ''} onChange={e => onChange({ ...value, kb: graphFilter.fieldValue(e.target.value) })}>
                <option value="">All</option>
                {options.kbs.map(kb => <option key={kb} value={kb}>{kb}</option>)}
            </select>
        </label>
        <label>
            Area
            <select value={value.area ?? ''} onChange={e => onChange({ ...value, area: graphFilter.fieldValue(e.target.value) })}>
                <option value="">All</option>
                {options.areas.map(area => <option key={area} value={area}>{area}</option>)}
            </select>
        </label>
        <label>
            Type
            <select value={value.type ?? ''} onChange={e => onChange({ ...value, type: graphFilter.fieldValue(e.target.value) })}>
                <option value="">All</option>
                {options.types.map(type => <option key={type} value={type}>{type}</option>)}
            </select>
        </label>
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
        {around !== undefined && (
            <>
                <label>
                    Depth around <code>{around}</code>
                    <select value={depth} onChange={e => onDepthChange(Number(e.target.value))}>
                        {DEPTHS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                </label>
                <button type="button" className="btn btn--ghost btn--sm" onClick={onClearAround}>Whole graph</button>
            </>
        )}
    </fieldset>
);
