import { useState } from 'react';
import { Badge, CloseButton, Group, NativeSelect, Paper, Stack, Text, Title, UnstyledButton } from '@mantine/core';
import type { DeadLink } from '../model/DeadLink.js';
import { DocumentSearch } from '../services/DocumentSearch.js';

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
        <Paper component="aside" className="side-panel" withBorder p="sm" aria-label="Dead links">
            <Stack gap="sm">
                <Group justify="space-between" wrap="nowrap">
                    <Title order={2} size="h4">Dead links</Title>
                    <CloseButton aria-label="Close" onClick={onClose} />
                </Group>
                <NativeSelect
                    label="Knowledge base of the source"
                    size="xs"
                    value={picked}
                    onChange={e => setKb(e.target.value)}
                    data={[
                        { value: '', label: `All (${links.length})` },
                        ...kbs.map(option => (
                            { value: option ?? '', label: `${option} (${links.filter(link => link.source.kb === option).length})` }
                        ))
                    ]}
                />
                {shown.length === 0 ? <Text size="sm">No dead links.</Text> : (
                    <ul className="dead-links">
                        {shown.map(({ source, target, reason }) => (
                            <li key={`${source.id} ${target.id}`}>
                                <UnstyledButton
                                    className="dead-links__row"
                                    aria-current={source.id === selectedId}
                                    onClick={() => onPick(source.id)}
                                >
                                    <Text size="sm">{search.label(source)}</Text>
                                    <Text size="xs" c="dimmed">{source.kb} · {source.docId}</Text>
                                    <Text size="sm">
                                        → {target.kb === source.kb ? target.docId ?? target.id : `${target.kb} · ${target.docId}`}
                                    </Text>
                                    {reason !== undefined && <Badge variant="default" size="sm" tt="none">{reason}</Badge>}
                                </UnstyledButton>
                            </li>
                        ))}
                    </ul>
                )}
            </Stack>
        </Paper>
    );
};
