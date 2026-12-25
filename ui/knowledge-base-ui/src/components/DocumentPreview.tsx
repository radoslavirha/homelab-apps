import { useEffect, useMemo, useRef, useState } from 'react';
import type { ComponentProps } from 'react';
import { Alert, Anchor, Group, Modal, Text, Typography } from '@mantine/core';
import Markdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { KnowledgeBaseApiClient } from '../api/KnowledgeBaseApiClient.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import { MarkdownDocument } from '../services/MarkdownDocument.js';
import { PreviewLinks } from '../services/PreviewLinks.js';
import { DiagramLinkContext } from './DiagramLinkContext.js';
import { HistoryButton } from './HistoryButton.js';
import { MarkdownPre } from './MarkdownPre.js';

interface Props {
    client: KnowledgeBaseApiClient;
    /** The node of the document the preview opens with. */
    node: GraphNode;
    /** The graph its links are resolved in. */
    graph: GraphModel;
    onClose: () => void;
}

const markdown = new MarkdownDocument();
const links = new PreviewLinks();

/** The whole document in a modal dialog, loaded when it opens; closed by its X, Escape or a press beside it. */
export const DocumentPreview = ({ client, node: opened, graph, onClose }: Props) => {
    const rendered = useRef<HTMLDivElement>(null);
    // The documents its links led through, for back and forward; gone when the preview closes.
    const [history, setHistory] = useState({ nodes: [opened], index: 0 });
    const node = history.nodes[history.index]!;
    // Kept with the node it was loaded for, so that a followed link never shows the previous text.
    const [loaded, setLoaded] = useState<{ id: string; body?: string; error?: string }>();
    const { body, error } = loaded?.id === node.id ? loaded : {};
    const kb = graph.knowledgeBases.find(({ linkId }) => linkId === node.kb)?.id;
    const docId = node.docId;
    const title = node.title ?? docId ?? node.id;

    // Mantine gives the focus back only when it sees a dialog close; this one goes away with the component.
    useEffect(() => {
        const opener = document.activeElement;
        return () => {
            if (opener instanceof HTMLElement) opener.focus();
        };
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

    const follow = (target: GraphNode) => {
        if (target.id === node.id) return;
        setHistory(({ nodes, index }) => ({ nodes: [...nodes.slice(0, index + 1), target], index: index + 1 }));
    };
    const step = (by: number) => setHistory(({ nodes, index }) => ({ nodes, index: index + by }));

    // What a link to a document or to a heading does, written in markdown or in a diagram.
    const openLink = (href: string) => {
        const link = links.resolve(href, node, graph);
        if (link.kind === 'document') {
            follow(link.node);
        } else if (link.kind === 'anchor' && rendered.current !== null) {
            links.anchorTarget(rendered.current, href)?.scrollIntoView?.();
        }
    };
    // Kept while the document is, so that a diagram is not marked up again on every render.
    const diagramLinks = useMemo(
        () => ({ kind: (href: string) => links.resolve(href, node, graph).kind, follow: openLink }),
        [node, graph]
    );

    // No link may navigate the app: only an external one is a real link, and it opens in a new tab.
    const DocumentLink = ({ href = '', id, title: hint, children }: ComponentProps<'a'>) => {
        const link = links.resolve(href, node, graph);
        if (link.kind === 'external') {
            return <a href={href} id={id} title={hint} target="_blank" rel="noopener noreferrer">{children}</a>;
        }
        if (link.kind === 'text') {
            return <span id={id}>{children}</span>;
        }
        return (
            <Anchor component="button" type="button" inherit id={id} title={hint} onClick={() => openLink(href)}>
                {children}
            </Anchor>
        );
    };

    return (
        <Modal.Root
            opened
            onClose={onClose}
            returnFocus={false}
            size="100%"
            xOffset="3vw"
            yOffset="4dvh"
            classNames={{ content: 'document-preview' }}
        >
            <Modal.Overlay />
            <Modal.Content aria-label={title}>
                <Modal.Header>
                    <Group gap="xs" ml="auto">
                        <HistoryButton direction="back" disabled={history.index === 0} onClick={() => step(-1)} />
                        <HistoryButton direction="forward" disabled={history.index === history.nodes.length - 1} onClick={() => step(1)} />
                        <Modal.CloseButton aria-label="Close" />
                    </Group>
                </Modal.Header>
                {/* Keyed by the document, so that each one starts at the top. */}
                <Modal.Body key={node.id} className="document-preview__body" ref={rendered}>
                    {error !== undefined && <Alert color="red">{error}</Alert>}
                    {error === undefined && body === undefined && <Text role="status">Loading…</Text>}
                    {body !== undefined && (
                        <DiagramLinkContext.Provider value={diagramLinks}>
                            <Typography className="document-preview__text">
                                <Markdown
                                    remarkPlugins={[remarkGfm]}
                                    skipHtml
                                    // `a` decides for itself what a link does, and needs `kb:` links as written.
                                    urlTransform={(url, key) => key === 'href' ? url : defaultUrlTransform(url)}
                                    components={{ a: DocumentLink, pre: MarkdownPre }}
                                >
                                    {body}
                                </Markdown>
                            </Typography>
                        </DiagramLinkContext.Provider>
                    )}
                </Modal.Body>
            </Modal.Content>
        </Modal.Root>
    );
};
