// ui/qr-manager-ui/src/pages/QrCodeDetailPage.spec.tsx
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/ui-kit';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { QrCodeDetailPage } from './QrCodeDetailPage.js';
import { RuntimeConfigProvider } from '../runtime/RuntimeConfigContext.js';
import { ApiStatusProvider } from '../runtime/ApiStatusContext.js';
import type { RuntimeConfig } from '../runtime/RuntimeConfig.js';

// The real provider rebuilds getAccessToken whenever the user (token) is renewed.
let auth = { getAccessToken: () => 't1' };
vi.mock('@radoslavirha/ui-auth', () => ({ useAuth: () => auth }));

const config = { apiBaseURL: 'http://api.test', basePath: '/' } as RuntimeConfig;
const json = (body: unknown) =>
    new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
const qr = {
    id: 'a1', slug: 'aaaa', label: 'Original', type: 'plant', active: true,
    targetURL: 'https://example.com', qrURL: 'http://x/r/aaaa', createdAt: 'c', updatedAt: 'u'
};

const tree = () => (
    <UiProvider env="test">
        <MemoryRouter initialEntries={['/admin/a1']}>
            <RuntimeConfigProvider value={config}>
                <ApiStatusProvider report={vi.fn()}>
                    <Routes>
                        <Route path="/admin" element={<p>the list</p>} />
                        <Route path="/admin/:id" element={<QrCodeDetailPage />} />
                    </Routes>
                </ApiStatusProvider>
            </RuntimeConfigProvider>
        </MemoryRouter>
    </UiProvider>
);

afterEach(() => {
    vi.restoreAllMocks();
});

describe('QrCodeDetailPage', () => {
    it('keeps unsaved edits when the access token is renewed', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockImplementation(() => Promise.resolve(json({ items: [qr] }))) });
        const { rerender } = render(tree());
        const label = await screen.findByRole('textbox', { name: 'Label' });
        await userEvent.clear(label);
        await userEvent.type(label, 'Edited');

        auth = { getAccessToken: () => 't2' }; // silent renewal → new getter identity
        rerender(tree());
        await new Promise(r => setTimeout(r, 50));

        expect(screen.getByRole('textbox', { name: 'Label' })).toHaveValue('Edited');
    });

    describe('delete', () => {
        /** Answers the list, and a DELETE with an empty 204. */
        const mockApi = () => {
            const fetchMock = vi.fn<typeof fetch>().mockImplementation((_url, init) =>
                Promise.resolve(init?.method === 'DELETE' ? new Response(null, { status: 204 }) : json({ items: [qr] })));
            Object.assign(globalThis, { fetch: fetchMock });
            return () => fetchMock.mock.calls.filter(([, init]) => init?.method === 'DELETE');
        };

        const openDialog = async () => {
            await userEvent.click(await screen.findByRole('button', { name: 'Delete' }));
            return within(await screen.findByRole('dialog', { name: 'Delete QR code aaaa?' }));
        };

        it('deletes nothing when the reader cancels', async () => {
            const deletions = mockApi();
            render(tree());

            const dialog = await openDialog();
            await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }));

            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
            expect(deletions()).toHaveLength(0);
        });

        it('deletes after the confirmation and goes back to the list', async () => {
            const deletions = mockApi();
            render(tree());

            const dialog = await openDialog();
            expect(deletions()).toHaveLength(0);
            await userEvent.click(dialog.getByRole('button', { name: 'Delete' }));

            expect(await screen.findByText('the list')).toBeInTheDocument();
            expect(deletions()).toHaveLength(1);
        });
    });
});
