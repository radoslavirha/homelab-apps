import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import { StatusBar } from './StatusBar.js';
import type { StatusVariant } from './StatusBar.js';
import { UiProvider } from './UiProvider.js';

const renderBar = (status: StatusVariant, message: string) =>
    render(<UiProvider env="test"><StatusBar status={status} message={message} /></UiProvider>);

describe('<StatusBar />', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.useRealTimers();
    });

    it('renders loading message', () => {
        renderBar('loading', 'Fetching data…');
        expect(screen.getByText('Fetching data…')).toBeInTheDocument();
    });

    it('renders error message', () => {
        renderBar('error', 'Something went wrong');
        expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    });

    it('renders ok message', () => {
        renderBar('ok', 'Done');
        expect(screen.getByText('Done')).toBeInTheDocument();
    });

    it.each(['loading', 'ok'] as const)('is a status while %s', (status) => {
        renderBar(status, 'Message');
        expect(screen.getByRole('status')).toHaveTextContent('Message');
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('is an alert on an error', () => {
        renderBar('error', 'Message');
        expect(screen.getByRole('alert')).toHaveTextContent('Message');
    });

    it('never cuts its text off, neither a long word nor in a column without room', () => {
        renderBar('error', 'Message');

        expect(screen.getByRole('alert')).toHaveStyle({ overflowWrap: 'anywhere', minHeight: 'min-content' });
    });

    it('fades out and hides after ok status', async () => {
        vi.useFakeTimers();
        renderBar('ok', 'Done');

        expect(screen.getByText('Done')).toBeInTheDocument();

        await act(async () => {
            vi.advanceTimersByTime(4700);
        });

        expect(screen.queryByText('Done')).not.toBeInTheDocument();
    });
});
