import { useEffect, useRef, useState } from 'react';
import { Alert, Badge, Card, Code, Group, Stack, Text, Title } from '@mantine/core';
import { Link } from 'react-router-dom';
import { Filters } from '../components/Filters.js';
import { useQrCodesClient } from '../api/useQrCodesClient.js';
import { useApiRecoveryCount } from '../runtime/ApiStatusContext.js';
import type { QrCode, QrCodeListFilter } from '../api/types.js';

export const QrCodeListPage = () => {
    const client = useQrCodesClient();

    const [filter, setFilter] = useState<QrCodeListFilter>({});
    const [items, setItems] = useState<QrCode[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    // Bumped on API recovery, but only when the last load failed.
    const recoveryCount = useApiRecoveryCount();
    const [reloadKey, setReloadKey] = useState(0);
    const failedRef = useRef(false);
    failedRef.current = error !== null;
    const seenRecovery = useRef(recoveryCount);
    useEffect(() => {
        if (seenRecovery.current !== recoveryCount) {
            seenRecovery.current = recoveryCount;
            if (failedRef.current) setReloadKey(k => k + 1);
        }
    }, [recoveryCount]);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setItems([]);
        client.list(filter)
            .then(list => {
                if (!cancelled) {
                    setItems(list);
                    setLoading(false);
                }
            })
            .catch(err => {
                if (!cancelled) {
                    setError((err as Error).message);
                    setLoading(false);
                }
            });
        return () => {
            cancelled = true;
        };
    }, [client, filter, reloadKey]);

    return (
        <Stack component="section">
            <Title order={1} size="h2">QR codes</Title>
            <Filters value={filter} onChange={setFilter} />
            {loading && <Text role="status">Loading…</Text>}
            {error && <Alert color="red">Error: {error}</Alert>}
            {!loading && !error && items.length === 0 && <Text>No QR codes match the current filter.</Text>}
            <Stack component="ul" gap="xs" className="qr-list">
                {items.map(item => (
                    <li key={item.id} data-testid={`qr-row-${item.slug}`}>
                        <Card component={Link} to={`/admin/${item.id}`} withBorder padding="sm" className="qr-list__row">
                            <Group gap="sm">
                                <Text fw={600}>{item.label}</Text>
                                <Code>{item.slug}</Code>
                                <Text size="sm" c="dimmed">{item.type}</Text>
                                {!item.active && <Badge color="red" variant="light" ml="auto">inactive</Badge>}
                            </Group>
                        </Card>
                    </li>
                ))}
            </Stack>
        </Stack>
    );
};
