import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ApiStatusBanner } from './ApiStatusBanner.js';
import type { ApiStatusBannerStatus } from './ApiStatusBanner.js';
import { UiProvider } from './UiProvider.js';

const renderBanner = (status: ApiStatusBannerStatus) =>
    render(<UiProvider env="test"><ApiStatusBanner status={status} serviceName="QR Manager API" /></UiProvider>);

describe('ApiStatusBanner', () => {
    it('renders nothing while ok', () => {
        renderBanner('ok');

        expect(screen.queryByText(/QR Manager API/)).not.toBeInTheDocument();
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('names the service when unreachable', () => {
        renderBanner('unreachable');

        expect(screen.getByText('Cannot reach QR Manager API.')).toBeInTheDocument();
    });

    it('says retrying when degraded', () => {
        renderBanner('degraded');

        expect(screen.getByText(/QR Manager API is having problems/)).toBeInTheDocument();
    });

    it('tells the user to sign in again when unauthenticated', () => {
        // Distinct from the other two on purpose: nothing is broken and nothing
        // is retrying, so "having problems — retrying" would be a lie that makes
        // the user wait for a recovery that cannot come.
        renderBanner('unauthenticated');

        expect(screen.getByText(/sign in again/)).toBeInTheDocument();
        expect(screen.queryByText(/retrying/)).not.toBeInTheDocument();
    });

    it.each(['degraded', 'unreachable', 'unauthenticated'] as const)('leaks no URL or status code when %s', (status) => {
        renderBanner(status);

        expect(screen.getByText(/QR Manager API/).textContent).not.toMatch(/https?:\/\/|\b\d{3}\b/);
    });
});
