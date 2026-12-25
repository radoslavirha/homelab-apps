import { useState } from 'react';
import { Alert, Button, Group, NativeSelect, Stack, TextInput, Title } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { useQrCodesClient } from '../api/useQrCodesClient.js';
import { QR_TYPES, type QrType } from '../api/types.js';

export const QrCodeCreatePage = () => {
    const client = useQrCodesClient();
    const navigate = useNavigate();

    const [targetURL, setTargetURL] = useState<string>('');
    const [label, setLabel] = useState<string>('');
    const [type, setType] = useState<QrType>('other');
    const [busy, setBusy] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
            const created = await client.create({ targetURL, label, type });
            navigate(`/admin/${created.id}`);
        } catch (err) {
            setError((err as Error).message);
            setBusy(false);
        }
    };

    return (
        <Stack component="section">
            <Title order={1} size="h2">New QR code</Title>
            <form onSubmit={e => void submit(e)}>
                <Stack>
                    <TextInput
                        label="Target URL"
                        type="url"
                        value={targetURL}
                        onChange={e => setTargetURL(e.target.value)}
                        required
                    />
                    <TextInput label="Label" value={label} onChange={e => setLabel(e.target.value)} required />
                    <NativeSelect
                        label="Type"
                        data={[...QR_TYPES]}
                        value={type}
                        onChange={e => setType(e.target.value as QrType)}
                    />
                    <Group>
                        <Button type="submit" disabled={busy}>Create</Button>
                    </Group>
                </Stack>
            </form>
            {error && <Alert color="red">{error}</Alert>}
        </Stack>
    );
};
