import { useState } from 'react';
import type { DeadLink } from '../model/DeadLink.js';
import { DocumentSearch } from '../services/DocumentSearch.js';
import { CloseButton } from './CloseButton.js';

interface Props {
    links: readonly DeadLink[];
    selectedId?: string;
    /** Called with the id of the document a clicked row's link is written in. */
    onPick: (sourceId: string) => void;
    onClose: () => void;
}

const search = new DocumentSearch();

/** Every dead link as source → target, to be fixed by hand; narrowed by the source's knowledge base. */
export const DeadLinksPanel = ({ links, selectedId, onPick, onClose }: Props) => {
    const [kb, setKb] = useState('');
    const kbs = [...new Set(links.map(link => link.source.kb))].sort();
    // A reload may drop the knowledge base picked before.
    const picked = kbs.includes(kb) ? kb : '';
    const shown = links.filter(link => picked === '' || link.source.kb === picked);

    return (
        <aside className="dead-links" aria-label="Dead links">
            <CloseButton onClick={onClose} />
            <h2>Dead links</h2>
            <label>
                Knowledge base of the source
                <select value={picked} onChange={e => setKb(e.target.value)}>
                    <option value="">All ({links.length})</option>
                    {kbs.map(option => (
                        <option key={option} value={option}>
                            {option} ({links.filter(link => link.source.kb === option).length})
                        </option>
                    ))}
                </select>
            </label>
            {shown.length === 0 ? <p>No dead links.</p> : (
                <ul>
                    {shown.map(({ source, target, reason }) => (
                        <li key={`${source.id} ${target.id}`}>
                            <button type="button" aria-current={source.id === selectedId} onClick={() => onPick(source.id)}>
                                <span>{search.label(source)}</span>
                                <small>{source.kb} · {source.docId}</small>
                                <span className="dead-links__target">
                                    → {target.kb === source.kb ? target.docId ?? target.id : `${target.kb} · ${target.docId}`}
                                </span>
                                {reason !== undefined && <span className="dead-links__reason">{reason}</span>}
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </aside>
    );
};
