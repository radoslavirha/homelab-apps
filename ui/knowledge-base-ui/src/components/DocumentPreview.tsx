import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import Markdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { KnowledgeBaseApiClient } from '../api/KnowledgeBaseApiClient.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import { MarkdownDocument } from '../services/MarkdownDocument.js';
import { PreviewLinks } from '../services/PreviewLinks.js';
import { CloseButton } from './CloseButton.js';

interface Props {
    client: KnowledgeBaseApiClient;
    /** The previewed document's node. */
    node: GraphNode;
    /** The graph its links are resolved in. */
    graph: GraphModel;
    /** A link to another document was used. */
    onOpen: (node: GraphNode) => void;
    onClose: () => void;
}

const markdown = new MarkdownDocument();
const links = new PreviewLinks();

/** The whole document in a modal dialog, loaded when it opens; closed by its X or Escape. */
export const DocumentPreview = ({ client, node, graph, onOpen, onClose }: Props) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const rendered = useRef<HTMLDivElement>(null);
    // Kept with the node it was loaded for, so that a followed link never shows the previous text.
    const [loaded, setLoaded] = useState<{ id: string; body?: string; error?: string }>();
    const { body, error } = loaded?.id === node.id ? loaded : {};
    const kb = graph.knowledgeBases.find(({ linkId }) => linkId === node.kb)?.id;
    const docId = node.docId;
    const title = node.title ?? docId ?? node.id;

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    useEffect(() => {
        if (kb === undefined || docId === undefined) return;
        let cancelled = false;
        client.getDocument(kb, docId)
            .then(document => {
                if (!cancelled) setLoaded({ id: node.id, body: markdown.body(document.content) });
            })
            .catch((reason: unknown) => {
                if (!cancelled) setLoaded({ id: node.id, error: reason instanceof Error ? reason.message : String(reason) });
            });
        return () => {
            cancelled = true;
        };
    }, [client, kb, docId, node.id]);

    // No link may navigate the app: only an external one is a real link, and it opens in a new tab.
    const Anchor = ({ href = '', id, title: hint, children }: ComponentProps<'a'>) => {
        const link = links.resolve(href, node, graph);
        if (link.kind === 'external') {
            return <a href={href} id={id} title={hint} target="_blank" rel="noopener noreferrer">{children}</a>;
        }
        if (link.kind === 'text') {
            return <span id={id}>{children}</span>;
        }
        return (
            <button
                type="button"
                id={id}
                title={hint}
                className="document-preview__link"
                onClick={() => {
                    if (link.kind === 'document') {
                        onOpen(link.node);
                    } else if (rendered.current !== null) {
                        links.anchorTarget(rendered.current, href)?.scrollIntoView?.();
                    }
                }}
            >
                {children}
            </button>
        );
    };

    return (
        <dialog
            ref={dialog}
            className="document-preview"
            aria-label={title}
            // Escape closes the dialog itself. A late event of a dialog opened again is ignored.
            onClose={() => {
                if (dialog.current?.open !== true) onClose();
            }}
        >
            <CloseButton onClick={onClose} />
            <div className="document-preview__body" ref={rendered}>
                {error !== undefined && <p role="alert">{error}</p>}
                {error === undefined && body === undefined && <p>Loading…</p>}
                {body !== undefined && (
                    <Markdown
                        remarkPlugins={[remarkGfm]}
                        skipHtml
                        // `a` decides for itself what a link does, and needs `kb:` links as written.
                        urlTransform={(url, key) => key === 'href' ? url : defaultUrlTransform(url)}
                        components={{ a: Anchor }}
                    >
                        {body}
                    </Markdown>
                )}
            </div>
        </dialog>
    );
};
