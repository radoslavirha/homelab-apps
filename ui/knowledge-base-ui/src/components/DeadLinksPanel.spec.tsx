import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { DeadLink } from '../model/DeadLink.js';
import { DeadLinksPanel } from './DeadLinksPanel.js';

const links: DeadLink[] = [
    {
        source: { id: 'a', kind: 'doc', kb: 'development', docId: 'a.md', title: 'A' },
        target: { id: 'x', kind: 'missing', kb: 'development', docId: 'x.md' },
        reason: 'missing'
    },
    {
        source: { id: 'b', kind: 'doc', kb: 'loxone', docId: 'b.md', title: 'B' },
        target: { id: 'y', kind: 'missing', kb: 'nowhere', docId: 'y.md' },
        reason: 'unknown-kb'
    }
];

const rows = () => within(screen.getByRole('list')).getAllByRole('button').map(row => row.textContent);

describe('<DeadLinksPanel />', () => {
    it('shows every link as source and target with its reason, the knowledge base of a foreign target too', () => {
        render(<UiProvider env="test"><DeadLinksPanel links={links} onPick={vi.fn()} onClose={vi.fn()} /></UiProvider>);

        expect(rows()).toEqual([
            'Adevelopment · a.md→ x.mdmissing',
            'Bloxone · b.md→ nowhere · y.mdunknown-kb'
        ]);
    });

    it('narrows to the knowledge base of the source', async () => {
        render(<UiProvider env="test"><DeadLinksPanel links={links} onPick={vi.fn()} onClose={vi.fn()} /></UiProvider>);

        await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Knowledge base of the source' }), 'loxone');

        expect(rows()).toEqual(['Bloxone · b.md→ nowhere · y.mdunknown-kb']);
    });

    it('reports the source of a clicked row, marks the selected one and closes', async () => {
        const onPick = vi.fn();
        const onClose = vi.fn();
        render(<UiProvider env="test"><DeadLinksPanel links={links} selectedId="b" onPick={onPick} onClose={onClose} /></UiProvider>);

        await userEvent.click(screen.getByRole('button', { name: /x\.md/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onPick).toHaveBeenCalledWith('a');
        expect(onClose).toHaveBeenCalledTimes(1);
        expect(screen.getByRole('button', { name: /y\.md/ })).toHaveAttribute('aria-current', 'true');
    });

    it('says so when there is none', () => {
        render(<UiProvider env="test"><DeadLinksPanel links={[]} onPick={vi.fn()} onClose={vi.fn()} /></UiProvider>);

        expect(screen.getByText('No dead links.')).toBeInTheDocument();
    });
});
