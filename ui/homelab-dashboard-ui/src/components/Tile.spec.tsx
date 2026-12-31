import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import { Tile } from './Tile.js';

const svc = { name: 'traefik', hostname: 'traefik.home', url: 'http://traefik.home/dashboard' };

const renderTile = (url = svc.url) =>
    render(<UiProvider env="test"><Tile svc={{ ...svc, url }} color="#5b8dd9" /></UiProvider>);

describe('<Tile />', () => {
    it('opens the service in a new tab', () => {
        renderTile();

        const link = screen.getByRole('link', { name: /traefik\.home/ });
        expect(link).toHaveAttribute('href', svc.url);
        expect(link).toHaveAttribute('target', '_blank');
    });

    it('shows the icon of the service', () => {
        renderTile();

        expect(screen.getByRole('presentation')).toHaveAttribute('src', 'http://traefik.home/favicon.ico');
        expect(screen.queryByText('tra')).not.toBeInTheDocument();
    });

    it('shows the first letters when the icon does not load', () => {
        renderTile();

        fireEvent.error(screen.getByRole('presentation'));

        expect(screen.getByText('tra')).toBeInTheDocument();
        expect(screen.queryByRole('presentation')).not.toBeInTheDocument();
    });

    it('shows the first letters when the address is not a URL', () => {
        renderTile('not a url');

        expect(screen.getByText('tra')).toBeInTheDocument();
    });
});
