import { useEffect, useRef, useState } from 'react';
import { Alert, Anchor, Button, Code, Group, Modal, Stack, Table, Text, TextInput, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useApiRecoveryCount, useRuntimeConfig } from '@radoslavirha/react-runtime';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { QrImage } from '../components/QrImage.js';
import { useQrCodesClient } from '../api/useQrCodesClient.js';
import type { QrCode } from '../api/types.js';
import type { RuntimeConfig } from '../runtime/RuntimeConfig.js';

export const QrCodeDetailPage = () => {
    const config = useRuntimeConfig<RuntimeConfig>();
    const client = useQrCodesClient();
    const { id = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [qrCode, setQrCode] = useState<QrCode | null>(null);
    const [draftTargetURL, setDraftTargetURL] = useState<string>('');
    const [draftLabel, setDraftLabel] = useState<string>('');
    const [busy, setBusy] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isDeleteDialogOpen, deleteDialog] = useDisclosure(false);

    // Reload on API recovery only when nothing loaded yet, so draft edits survive.
    const recoveryCount = useApiRecoveryCount();
    const [reloadKey, setReloadKey] = useState(0);
    const needsLoadRef = useRef(false);
    needsLoadRef.current = qrCode === null && error !== null;
    const seenRecovery = useRef(recoveryCount);
    useEffect(() => {
        if (seenRecovery.current !== recoveryCount) {
            seenRecovery.current = recoveryCount;
            if (needsLoadRef.current) setReloadKey(k => k + 1);
        }
    }, [recoveryCount]);

    useEffect(() => {
        let cancelled = false;
        setError(null);
        client.list({})
            .then(list => list.find(q => q.id === id))
            .then(found => {
                if (cancelled) return;
                if (!found) {
                    setError(`QR code ${id} not found.`);
                    return;
                }
                setQrCode(found);
                setDraftTargetURL(found.targetURL);
                setDraftLabel(found.label);
            })
            .catch(err => {
                if (!cancelled) setError((err as Error).message);
            });
        return () => {
            cancelled = true;
        };
    }, [client, id, reloadKey]);

    const save = async () => {
        if (!qrCode) return;
        setBusy(true);
        setError(null);
        try {
            const updated = await client.update(qrCode.id, { targetURL: draftTargetURL, label: draftLabel });
            setQrCode(updated);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const toggleActive = async () => {
        if (!qrCode) return;
        setBusy(true);
        setError(null);
        try {
            const next = qrCode.active ? await client.deactivate(qrCode.id) : await client.activate(qrCode.id);
            setQrCode(next);
        } catch (err) {
            setError((err as Error).message);
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!qrCode) return;
        deleteDialog.close();
        setBusy(true);
        setError(null);
        try {
            await client.remove(qrCode.id);
            navigate('/admin');
        } catch (err) {
            setError((err as Error).message);
            setBusy(false);
        }
    };

    if (error && !qrCode) {
        return <Alert color="red">{error}</Alert>;
    }
    if (!qrCode) {
        return <Text role="status">Loading…</Text>;
    }

    return (
        <Stack component="section">
            <div>
                <Anchor component={Link} to="/admin" size="sm">← Back to list</Anchor>
                <Title order={1} size="h2" style={{ overflowWrap: 'anywhere' }}>{qrCode.label}</Title>
            </div>
            <QrImage qrCode={qrCode} apiBaseURL={config.apiBaseURL} />
            <Table variant="vertical" withTableBorder>
                <Table.Tbody>
                    <Table.Tr><Table.Th>Slug</Table.Th><Table.Td><Code>{qrCode.slug}</Code></Table.Td></Table.Tr>
                    <Table.Tr><Table.Th>Type</Table.Th><Table.Td>{qrCode.type}</Table.Td></Table.Tr>
                    <Table.Tr><Table.Th>Active</Table.Th><Table.Td>{qrCode.active ? 'yes' : 'no'}</Table.Td></Table.Tr>
                    <Table.Tr><Table.Th>Created</Table.Th><Table.Td>{qrCode.createdAt}</Table.Td></Table.Tr>
                    <Table.Tr><Table.Th>Updated</Table.Th><Table.Td>{qrCode.updatedAt}</Table.Td></Table.Tr>
                </Table.Tbody>
            </Table>
            <form
                onSubmit={e => {
                    e.preventDefault();
                    void save();
                }}
            >
                <Stack>
                    <TextInput
                        label="Target URL"
                        type="url"
                        value={draftTargetURL}
                        onChange={e => setDraftTargetURL(e.target.value)}
                        required
                    />
                    <TextInput
                        label="Label"
                        value={draftLabel}
                        onChange={e => setDraftLabel(e.target.value)}
                        required
                    />
                    <Group>
                        <Button type="submit" disabled={busy}>Save</Button>
                        <Button variant="default" onClick={() => void toggleActive()} disabled={busy}>
                            {qrCode.active ? 'Deactivate' : 'Activate'}
                        </Button>
                        <Button color="red" onClick={deleteDialog.open} disabled={busy}>Delete</Button>
                    </Group>
                </Stack>
            </form>
            {error && <Alert color="red">{error}</Alert>}
            <Modal
                opened={isDeleteDialogOpen}
                onClose={deleteDialog.close}
                title={`Delete QR code ${qrCode.slug}?`}
                withCloseButton={false}
            >
                <Stack>
                    <Text>This cannot be undone.</Text>
                    <Group justify="flex-end">
                        <Button variant="default" onClick={deleteDialog.close} data-autofocus>Cancel</Button>
                        <Button color="red" onClick={() => void remove()}>Delete</Button>
                    </Group>
                </Stack>
            </Modal>
        </Stack>
    );
};
