import { useState } from 'react';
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

/** The search field and, under it, its matches. A pick or Escape closes the list, typing opens it. */
export const SearchBox = ({ query, onQueryChange, matches, onPick }: Props) => {
    const [open, setOpen] = useState(false);

    const pick = (nodeId: string) => {
        setOpen(false);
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
            <input
                type="search"
                aria-label="Search documents by title or path"
                placeholder="Search title or path…"
                value={query}
                onChange={e => {
                    setOpen(true);
                    onQueryChange(e.target.value);
                }}
                onFocus={() => setOpen(true)}
                onKeyDown={e => {
                    if (e.key === 'Escape') setOpen(false);
                }}
            />
            {open && query.trim() !== '' && (
                <div className="search__results">
                    <p role="status">{matches.length === 1 ? '1 match' : `${matches.length} matches`}</p>
                    <ul>
                        {matches.slice(0, LISTED).map(node => (
                            <li key={node.id}>
                                <button type="button" onClick={() => pick(node.id)}>
                                    <span>{search.label(node)}</span>
                                    <small>{node.kb} · {node.docId}</small>
                                </button>
                            </li>
                        ))}
                    </ul>
                    {matches.length > LISTED && <p>{matches.length - LISTED} more, type further to narrow</p>}
                </div>
            )}
        </form>
    );
};
