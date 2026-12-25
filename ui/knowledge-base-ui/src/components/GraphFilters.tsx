import { useRef, useState } from 'react';
import { Button, Code, Fieldset, Group, Menu, NativeSelect, Stack } from '@mantine/core';
import type { Facet } from '../model/Facet.js';
import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from '../services/GraphFilter.js';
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
    /** The facet picked last under "+ Filter"; its pill opens at once. */
    const [latest, setLatest] = useState<string>();
    const addButton = useRef<HTMLButtonElement>(null);

    const idOf = (facet: Facet) => `${facet.source}.${facet.key}`;
    const labelOf = (facet: Facet) =>
        options.facets.some(other => other.key === facet.key && other.source !== facet.source) ? `${facet.key} (${facet.source})` : facet.key;
    const valuesOf = (facet: Facet) =>
        value.facets.find(pick => pick.source === facet.source && pick.key === facet.key)?.values ?? [];
    // In the order the API lists them, so that a pill keeps its place while its values change.
    const isUsed = (facet: Facet) => valuesOf(facet).length > 0 || added.includes(idOf(facet));
    const used = options.facets.filter(isUsed);
    const unused = options.facets.filter(facet => !isUsed(facet));

    // When one closes, another menu may have opened since.
    const toggle = (id: string) => (opened: boolean) => setOpen(current => opened ? id : current === id ? undefined : current);
    const pick = (facet: Facet, values: readonly string[]) =>
        onChange({ ...value, facets: graphFilter.select(value.facets, facet.source, facet.key, values) });
    const keep = (facet: Facet) => setAdded(current => [...current.filter(id => id !== idOf(facet)), idOf(facet)]);

    return (
        <Fieldset legend="Filters" miw={0} py="xs">
            <Stack gap="xs">
                <Group gap="xs" align="flex-end">
                    <NativeSelect
                        label="Knowledge base"
                        size="xs"
                        data={[{ value: '', label: 'All' }, ...options.kbs]}
                        value={value.kb ?? ''}
                        onChange={e => onChange({ ...value, kb: graphFilter.fieldValue(e.target.value) })}
                    />
                    {unused.length > 0 && (
                        <Menu position="bottom-start" clickOutsideCapture opened={open === ADD} onChange={toggle(ADD)}>
                            <Menu.Target>
                                <Button ref={addButton} variant="default" size="xs">+ Filter</Button>
                            </Menu.Target>
                            <Menu.Dropdown className="menu-list">
                                {unused.map(facet => (
                                    <Menu.Item
                                        key={idOf(facet)}
                                        onClick={() => {
                                            keep(facet);
                                            setLatest(idOf(facet));
                                        }}
                                    >
                                        {labelOf(facet)}
                                    </Menu.Item>
                                ))}
                            </Menu.Dropdown>
                        </Menu>
                    )}
                    {around !== undefined && (
                        <>
                            <NativeSelect
                                label={<>Depth around <Code style={{ overflowWrap: 'anywhere' }}>{around}</Code></>}
                                size="xs"
                                data={DEPTHS.map(String)}
                                value={String(depth)}
                                onChange={e => onDepthChange(Number(e.target.value))}
                            />
                            <Button variant="default" size="xs" onClick={onClearAround}>Whole graph</Button>
                        </>
                    )}
                </Group>
                {used.length > 0 && (
                    <Group gap="xs">
                        {used.map(facet => (
                            <FacetPill
                                key={idOf(facet)}
                                facet={facet}
                                label={labelOf(facet)}
                                values={valuesOf(facet)}
                                opened={open === idOf(facet)}
                                onOpenedChange={toggle(idOf(facet))}
                                startsOpen={latest === idOf(facet)}
                                onChange={values => {
                                    // Unticking the last value leaves the pill.
                                    keep(facet);
                                    pick(facet, values);
                                }}
                                onRemove={() => {
                                    setOpen(undefined);
                                    setLatest(undefined);
                                    setAdded(current => current.filter(id => id !== idOf(facet)));
                                    if (valuesOf(facet).length > 0) pick(facet, []);
                                    addButton.current?.focus();
                                }}
                            />
                        ))}
                        <Button
                            variant="default"
                            size="xs"
                            onClick={() => {
                                setLatest(undefined);
                                setAdded([]);
                                if (value.facets.length > 0) onChange({ ...value, facets: [] });
                                addButton.current?.focus();
                            }}
                        >
                            Clear filters
                        </Button>
                    </Group>
                )}
            </Stack>
        </Fieldset>
    );
};
