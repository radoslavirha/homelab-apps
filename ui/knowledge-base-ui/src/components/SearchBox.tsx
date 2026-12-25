import { Combobox, Text, TextInput, useCombobox } from '@mantine/core';
import type { GraphNode } from '../model/GraphNode.js';
import { DocumentSearch } from '../services/DocumentSearch.js';

interface Props {
    query: string;
    onQueryChange: (query: string) => void;
    /** The documents the query matches, best first. */
    matches: readonly GraphNode[];
    onPick: (nodeId: string) => void;
}

/** How many matches are listed; the graph highlights all of them. */
const LISTED = 10;

const search = new DocumentSearch();

/**
 * The search field and, under it, its matches. A pick, Escape or leaving the field closes the list, typing or a click
 * into the field opens it.
 * Enter picks the match the arrow keys are on, else the first one.
 */
export const SearchBox = ({ query, onQueryChange, matches, onPick }: Props) => {
    const list = useCombobox({ onDropdownClose: () => list.resetSelectedOption() });

    const pick = (nodeId: string) => {
        list.closeDropdown();
        onPick(nodeId);
    };

    return (
        <form
            className="search"
            role="search"
            onSubmit={e => {
                e.preventDefault();
                if (matches[0] !== undefined) pick(matches[0].id);
            }}
        >
            <Combobox store={list} onOptionSubmit={pick}>
                <Combobox.Target>
                    <TextInput
                        type="search"
                        size="xs"
                        aria-label="Search documents by title or path"
                        placeholder="Search title or path…"
                        value={query}
                        onChange={e => {
                            list.openDropdown();
                            // The option the arrow keys were on may be another document now.
                            list.resetSelectedOption();
                            onQueryChange(e.target.value);
                        }}
                        onFocus={() => list.openDropdown()}
                        // The field keeps the focus after a pick, so a click into it brings no focus event.
                        onClick={() => list.openDropdown()}
                        onBlur={() => list.closeDropdown()}
                    />
                </Combobox.Target>
                <Combobox.Dropdown hidden={query.trim() === ''}>
                    <Combobox.Header>
                        <Text role="status" size="xs" c="dimmed">{matches.length === 1 ? '1 match' : `${matches.length} matches`}</Text>
                    </Combobox.Header>
                    <Combobox.Options aria-label="Matches" mah="50vh" className="search__matches">
                        {matches.slice(0, LISTED).map(node => (
                            <Combobox.Option key={node.id} value={node.id}>
                                <Text size="sm">{search.label(node)}</Text>
                                <Text size="xs" className="search__path">{node.kb} · {node.docId}</Text>
                            </Combobox.Option>
                        ))}
                    </Combobox.Options>
                    {matches.length > LISTED && (
                        <Combobox.Footer>
                            <Text size="xs" c="dimmed">{matches.length - LISTED} more, type further to narrow</Text>
                        </Combobox.Footer>
                    )}
                </Combobox.Dropdown>
            </Combobox>
        </form>
    );
};
