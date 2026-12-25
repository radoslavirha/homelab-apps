import { useState } from 'react';
import { Button, CloseButton, Code, DataList, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import { ExternalUrl } from '../services/ExternalUrl.js';
import { NodeFields } from '../services/NodeFields.js';
import { OpenKnowledgeLinks } from '../services/OpenKnowledgeLinks.js';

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

    const fields = [
        external ? { name: 'URL', value: <Code>{node.id}</Code> } : { name: 'Knowledge base', value: node.kb },
        node.kind === 'missing' && {
            name: 'Missing',
            value: node.reason === undefined ? node.docId ?? node.id : `${node.docId ?? node.id} (${node.reason})`
        },
        node.kind === 'doc' && node.docId !== undefined && { name: 'Id', value: <Code>{node.docId}</Code> },
        ...nodeFields.entries(node),
        node.in !== undefined && { name: 'Linked from', value: node.in },
        node.out !== undefined && { name: 'Links to', value: node.out }
    ].filter(field => field !== false);

    return (
        <Paper component="aside" className="side-panel" withBorder p="sm" aria-label="Selected node">
            <Stack gap="sm">
                <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <Title order={2} size="h4" miw={0}>{title}</Title>
                    <CloseButton aria-label="Close" onClick={onClose} />
                </Group>
                {node.kind === 'doc' && node.docId !== undefined && knowledgeBase !== undefined && (
                    <Button variant="default" size="xs" onClick={onPreview}>Preview</Button>
                )}
                {open !== undefined && <Button component="a" variant="default" size="xs" href={open}>Open in OpenKnowledge</Button>}
                {github !== undefined && (
                    <Button component="a" variant="default" size="xs" href={github} target="_blank" rel="noreferrer">Open on GitHub</Button>
                )}
                {external && externalUrl.openable(node.id) && (
                    <Button component="a" variant="default" size="xs" href={node.id} target="_blank" rel="noreferrer">
                        {externalUrl.action(node.id)}
                    </Button>
                )}
                {node.kind === 'doc' && <Button variant="default" size="xs" onClick={onShowAround}>Show neighbourhood</Button>}
                {node.kind === 'hidden' && <Text size="sm">You may not read this knowledge base.</Text>}
                <DataList orientation="vertical">
                    {fields.map(({ name, value }) => (
                        <DataList.Item key={name}>
                            <DataList.ItemLabel>{name}</DataList.ItemLabel>
                            <DataList.ItemValue>{value}</DataList.ItemValue>
                        </DataList.Item>
                    ))}
                </DataList>
                {knowledgeBase?.git !== undefined && (
                    <form
                        onSubmit={e => {
                            e.preventDefault();
                            onFolderChange(draft.trim().length === 0 ? undefined : draft.trim());
                        }}
                    >
                        <Stack gap="xs">
                            <TextInput
                                label={`Local folder of ${knowledgeBase.linkId}`}
                                size="xs"
                                value={draft}
                                placeholder="/Users/you/src/knowledge-base"
                                onChange={e => setDraft(e.target.value)}
                            />
                            <Group gap="xs">
                                <Button type="submit" variant="default" size="xs">Save</Button>
                                {folder !== undefined && (
                                    <Button variant="default" size="xs" onClick={() => onFolderChange(undefined)}>Forget</Button>
                                )}
                            </Group>
                        </Stack>
                    </form>
                )}
            </Stack>
        </Paper>
    );
};
