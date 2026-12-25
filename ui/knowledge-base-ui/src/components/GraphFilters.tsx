import { useId, useRef, useState } from 'react';
import type { Facet } from '../model/Facet.js';
import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from '../services/GraphFilter.js';
import { Dropdown } from './Dropdown.js';
import { FacetPill } from './FacetPill.js';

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

/** The menu that is not a facet's; a facet's id has a dot. */
const ADD = 'add';

const graphFilter = new GraphFilter();

/**
 * What is always there in the first row, and a pill per facet in use in a second one, which is there
 * only with a pill: the buttons of the first row keep their place while pills come and go.
 * One menu is open at a time. A pill stays until it is removed, also without a value: it then lets
 * everything through, so only this component knows about it.
 */
export const GraphFilters = ({ options, value, onChange, around, depth, onDepthChange, onClearAround }: Props) => {
    const [open, setOpen] = useState<string>();
    /** The facets given a pill here, whether or not a value is picked. */
    const [added, setAdded] = useState<readonly string[]>([]);
    const addButton = useRef<HTMLButtonElement>(null);
    const kbId = useId();

    const idOf = (facet: Facet) => `${facet.source}.${facet.key}`;
    const labelOf = (facet: Facet) =>
        options.facets.some(other => other.key === facet.key && other.source !== facet.source) ? `${facet.key} (${facet.source})` : facet.key;
    const valuesOf = (facet: Facet) =>
        value.facets.find(pick => pick.source === facet.source && pick.key === facet.key)?.values ?? [];
    // In the order the API lists them, so that a pill keeps its place while its values change.
    const isUsed = (facet: Facet) => valuesOf(facet).length > 0 || added.includes(idOf(facet));
    const used = options.facets.filter(isUsed);
    const unused = options.facets.filter(facet => !isUsed(facet));

    const menu = (id: string) => ({
        open: open === id,
        onToggle: () => setOpen(current => current === id ? undefined : id),
        // Another menu may have opened since.
        onClose: () => setOpen(current => current === id ? undefined : current)
    });
    const pick = (facet: Facet, values: readonly string[]) =>
        onChange({ ...value, facets: graphFilter.select(value.facets, facet.source, facet.key, values) });
    const keep = (facet: Facet) => setAdded(current => [...current.filter(id => id !== idOf(facet)), idOf(facet)]);

    return (
        <fieldset className="filters">
            <legend>Filters</legend>
            <div className="filters__row">
                <div className="filters__field">
                    <label htmlFor={kbId}>Knowledge base</label>
                    <select
                        id={kbId}
                        value={value.kb ?? ''}
                        onChange={e => onChange({ ...value, kb: graphFilter.fieldValue(e.target.value) })}
                    >
                        <option value="">All</option>
                        {options.kbs.map(kb => <option key={kb} value={kb}>{kb}</option>)}
                    </select>
                </div>
                {unused.length > 0 && (
                    <Dropdown label="+ Filter" panelLabel="Fields to filter by" buttonRef={addButton} {...menu(ADD)}>
                        {unused.map(facet => (
                            <button
                                key={idOf(facet)}
                                type="button"
                                onClick={() => {
                                    keep(facet);
                                    setOpen(idOf(facet));
                                }}
                            >
                                {labelOf(facet)}
                            </button>
                        ))}
                    </Dropdown>
                )}
                {around !== undefined && (
                    <>
                        <label className="filters__field">
                            Depth around <code>{around}</code>
                            <select value={depth} onChange={e => onDepthChange(Number(e.target.value))}>
                                {DEPTHS.map(d => <option key={d} value={d}>{d}</option>)}
                            </select>
                        </label>
                        <button type="button" className="btn btn--ghost btn--sm" onClick={onClearAround}>Whole graph</button>
                    </>
                )}
            </div>
            {used.length > 0 && (
                <div className="filters__row">
                    {used.map(facet => (
                        <FacetPill
                            key={idOf(facet)}
                            facet={facet}
                            label={labelOf(facet)}
                            values={valuesOf(facet)}
                            {...menu(idOf(facet))}
                            onChange={values => {
                                // Unticking the last value leaves the pill.
                                keep(facet);
                                pick(facet, values);
                            }}
                            onRemove={() => {
                                setOpen(undefined);
                                setAdded(current => current.filter(id => id !== idOf(facet)));
                                if (valuesOf(facet).length > 0) pick(facet, []);
                                addButton.current?.focus();
                            }}
                        />
                    ))}
                    <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => {
                            setAdded([]);
                            if (value.facets.length > 0) onChange({ ...value, facets: [] });
                            addButton.current?.focus();
                        }}
                    >
                        Clear filters
                    </button>
                </div>
            )}
        </fieldset>
    );
};
