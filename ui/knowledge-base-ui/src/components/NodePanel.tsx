import { useState } from 'react';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import { OpenKnowledgeLinks } from '../services/OpenKnowledgeLinks.js';

interface Props {
    node: GraphNode;
    /** The node's knowledge base; unset for one the caller may not read. */
    knowledgeBase?: KnowledgeBase;
    /** The local clone folder set for the node's knowledge base in this browser. */
    folder?: string;
    onFolderChange: (folder: string | undefined) => void;
    onShowAround: () => void;
    onClose: () => void;
}

const links = new OpenKnowledgeLinks();

/** The selected node: what it is, where it opens, and the local folder of its knowledge base. */
export const NodePanel = ({ node, knowledgeBase, folder, onFolderChange, onShowAround, onClose }: Props) => {
    // The parent remounts the panel when the node or the saved folder changes.
    const [draft, setDraft] = useState(folder ?? '');

    const open = links.open(knowledgeBase, node, folder);
    const github = links.github(knowledgeBase, node);

    return (
        <aside className="node-panel" aria-label="Selected node">
            <button type="button" className="node-panel__close" onClick={onClose}>Close</button>
            <h2>{node.kind === 'hidden' ? node.kb : node.title ?? node.docId ?? node.id}</h2>
            <dl>
                <dt>Knowledge base</dt>
                <dd>{node.kb}</dd>
                {node.kind === 'hidden' && <dd>You may not read this knowledge base.</dd>}
                {node.kind === 'missing' && (
                    <>
                        <dt>Missing</dt>
                        <dd>{node.docId ?? node.id}{node.reason !== undefined && ` (${node.reason})`}</dd>
                    </>
                )}
                {node.kind === 'doc' && node.docId !== undefined && (<><dt>Id</dt><dd><code>{node.docId}</code></dd></>)}
                {node.type !== undefined && (<><dt>Type</dt><dd>{node.type}</dd></>)}
                {node.area !== undefined && (<><dt>Area</dt><dd>{node.area}</dd></>)}
                {node.in !== undefined && (<><dt>Linked from</dt><dd>{node.in}</dd></>)}
                {node.out !== undefined && (<><dt>Links to</dt><dd>{node.out}</dd></>)}
            </dl>
            <p className="node-panel__links">
                {open !== undefined && <a href={open}>Open in OpenKnowledge</a>}
                {github !== undefined && <a href={github} target="_blank" rel="noreferrer">Open on GitHub</a>}
            </p>
            {node.kind === 'doc' && <button type="button" onClick={onShowAround}>Show neighbourhood</button>}
            {knowledgeBase?.git !== undefined && (
                <form
                    className="node-panel__folder"
                    onSubmit={e => {
                        e.preventDefault();
                        onFolderChange(draft.trim().length === 0 ? undefined : draft.trim());
                    }}
                >
                    <label>
                        Local folder of {knowledgeBase.linkId}
                        <input
                            value={draft}
                            placeholder="/Users/you/src/knowledge-base"
                            onChange={e => setDraft(e.target.value)}
                        />
                    </label>
                    <button type="submit">Save</button>
                    {folder !== undefined && (
                        <button type="button" onClick={() => onFolderChange(undefined)}>Forget</button>
                    )}
                </form>
            )}
        </aside>
    );
};
