import { useEffect, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { KnowledgeBaseApiClient } from '../api/KnowledgeBaseApiClient.js';
import { MarkdownDocument } from '../services/MarkdownDocument.js';
import { CloseButton } from './CloseButton.js';

interface Props {
    client: KnowledgeBaseApiClient;
    /** Config id of the document's knowledge base. */
    kb: string;
    /** The document's id in that knowledge base. */
    id: string;
    title: string;
    onClose: () => void;
}

const markdown = new MarkdownDocument();

const ExternalLink = ({ href, title, children }: ComponentProps<'a'>) => (
    <a href={href} title={title} target="_blank" rel="noreferrer">{children}</a>
);

/** The whole document in a modal dialog, loaded when it opens; closed by its X or Escape. */
export const DocumentPreview = ({ client, kb, id, title, onClose }: Props) => {
    const dialog = useRef<HTMLDialogElement>(null);
    const [body, setBody] = useState<string>();
    const [error, setError] = useState<string>();

    useEffect(() => {
        const element = dialog.current;
        element?.showModal();
        return () => element?.close();
    }, []);

    useEffect(() => {
        let cancelled = false;
        client.getDocument(kb, id)
            .then(document => {
                if (!cancelled) setBody(markdown.body(document.content));
            })
            .catch((reason: unknown) => {
                if (!cancelled) setError(reason instanceof Error ? reason.message : String(reason));
            });
        return () => {
            cancelled = true;
        };
    }, [client, kb, id]);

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
            <header className="document-preview__header">
                <h2>{title}</h2>
                <CloseButton onClick={onClose} />
            </header>
            <div className="document-preview__body">
                {error !== undefined && <p role="alert">{error}</p>}
                {error === undefined && body === undefined && <p>Loading…</p>}
                {body !== undefined && (
                    <Markdown remarkPlugins={[remarkGfm]} skipHtml components={{ a: ExternalLink }}>{body}</Markdown>
                )}
            </div>
        </dialog>
    );
};
