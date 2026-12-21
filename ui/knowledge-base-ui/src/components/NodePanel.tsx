import { Fragment, useState } from 'react';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import { ExternalUrl } from '../services/ExternalUrl.js';
import { NodeFields } from '../services/NodeFields.js';
import { OpenKnowledgeLinks } from '../services/OpenKnowledgeLinks.js';
import { CloseButton } from './CloseButton.js';

interface Props {
    node: GraphNode;
    /** The node's knowledge base; unset for one the caller may not read. */
    knowledgeBase?: KnowledgeBase;
    /** The local clone folder set for the node's knowledge base in this browser. */
    folder?: string;
    onFolderChange: (folder: string | undefined) => void;
    onShowAround: () => void;
    onPreview: () => void;
    onClose: () => void;
}

const links = new OpenKnowledgeLinks();
const externalUrl = new ExternalUrl();
const nodeFields = new NodeFields();

/** The selected node: what it is, where it opens, and the local folder of its knowledge base. */
export const NodePanel = ({ node, knowledgeBase, folder, onFolderChange, onShowAround, onPreview, onClose }: Props) => {
    // The parent remounts the panel when the node or the saved folder changes.
    const [draft, setDraft] = useState(folder ?? '');

    const open = links.open(knowledgeBase, node, folder);
    const github = links.github(knowledgeBase, node);
    const external = node.kind === 'external';
    const title = node.kind === 'hidden' ? node.kb
        : external ? externalUrl.label(node.id)
            : node.title ?? node.docId ?? node.id;

    return (
        <aside className="node-panel" aria-label="Selected node">
            <CloseButton onClick={onClose} />
            <h2>{title}</h2>
            <p className="node-panel__actions">
                {node.kind === 'doc' && node.docId !== undefined && knowledgeBase !== undefined && (
                    <button type="button" className="btn btn--ghost btn--sm" onClick={onPreview}>Preview</button>
                )}
                {open !== undefined && <a className="btn btn--ghost btn--sm" href={open}>Open in OpenKnowledge</a>}
                {github !== undefined && <a className="btn btn--ghost btn--sm" href={github} target="_blank" rel="noreferrer">Open on GitHub</a>}
                {external && externalUrl.openable(node.id) && <a className="btn btn--ghost btn--sm" href={node.id} target="_blank" rel="noreferrer">{externalUrl.action(node.id)}</a>}
                {node.kind === 'doc' && <button type="button" className="btn btn--ghost btn--sm" onClick={onShowAround}>Show neighbourhood</button>}
            </p>
            <dl>
                {external
                    ? (<><dt>URL</dt><dd><code>{node.id}</code></dd></>)
                    : (<><dt>Knowledge base</dt><dd>{node.kb}</dd></>)}
                {node.kind === 'hidden' && <dd>You may not read this knowledge base.</dd>}
                {node.kind === 'missing' && (
                    <>
                        <dt>Missing</dt>
                        <dd>{node.docId ?? node.id}{node.reason !== undefined && ` (${node.reason})`}</dd>
                    </>
                )}
                {node.kind === 'doc' && node.docId !== undefined && (<><dt>Id</dt><dd><code>{node.docId}</code></dd></>)}
                {nodeFields.entries(node).map(field => (<Fragment key={field.name}><dt>{field.name}</dt><dd>{field.value}</dd></Fragment>))}
                {node.in !== undefined && (<><dt>Linked from</dt><dd>{node.in}</dd></>)}
                {node.out !== undefined && (<><dt>Links to</dt><dd>{node.out}</dd></>)}
            </dl>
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
                    <button type="submit" className="btn btn--ghost btn--sm">Save</button>
                    {folder !== undefined && (
                        <button type="button" className="btn btn--ghost btn--sm" onClick={() => onFolderChange(undefined)}>Forget</button>
                    )}
                </form>
            )}
        </aside>
    );
};
