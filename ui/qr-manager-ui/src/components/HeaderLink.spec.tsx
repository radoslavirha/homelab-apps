import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import { MemoryRouter } from 'react-router-dom';
import { HeaderLink } from './HeaderLink.js';

const renderAt = (path: string) => render(
    <UiProvider env="test">
        <MemoryRouter initialEntries={[path]}>
            <HeaderLink to="/admin" end>List</HeaderLink>
        </MemoryRouter>
    </UiProvider>
);

describe('<HeaderLink />', () => {
    it('is marked as the current page on its route', () => {
        renderAt('/admin');

        const link = screen.getByRole('link', { name: 'List' });
        expect(link).toHaveAttribute('href', '/admin');
        expect(link).toHaveAttribute('aria-current', 'page');
        expect(link).toHaveAttribute('data-variant', 'light');
    });

    it('is not marked on a route below it when it asks for the exact one', () => {
        renderAt('/admin/new');

        const link = screen.getByRole('link', { name: 'List' });
        expect(link).not.toHaveAttribute('aria-current');
        expect(link).toHaveAttribute('data-variant', 'subtle');
    });
});
