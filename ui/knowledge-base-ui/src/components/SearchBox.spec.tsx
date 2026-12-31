import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { GraphNode } from '../model/GraphNode.js';
import { SearchBox } from './SearchBox.js';

const documents = (count: number): GraphNode[] => Array.from({ length: count }, (_, index) => (
    { id: `id${index}`, kind: 'doc', kb: 'development', docId: `doc${index}.md`, title: `Doc ${index}` }
));

const Harness = ({ matches, onPick }: { matches: GraphNode[]; onPick: (id: string) => void }) => {
    const [query, setQuery] = useState('');
    return <SearchBox query={query} onQueryChange={setQuery} matches={matches} onPick={onPick} />;
};

const input = () => screen.getByRole('searchbox', { name: 'Search documents by title or path' });

/** jsdom has none, and the list scrolls to the match the arrow keys are on. */
const fakeScrolling = () => Object.assign(Element.prototype, { scrollIntoView: vi.fn() });

describe('<SearchBox />', () => {
    it('lists nothing until something is typed', () => {
        render(<UiProvider env="test"><Harness matches={documents(1)} onPick={vi.fn()} /></UiProvider>);

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('picks a clicked match and closes the list', async () => {
        const onPick = vi.fn();
        render(<UiProvider env="test"><Harness matches={documents(2)} onPick={onPick} /></UiProvider>);

        await userEvent.type(input(), 'doc');
        expect(screen.getByRole('status')).toHaveTextContent('2 matches');
        await userEvent.click(screen.getByRole('option', { name: /Doc 1/ }));

        expect(onPick).toHaveBeenCalledWith('id1');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('picks the first match on Enter', async () => {
        const onPick = vi.fn();
        render(<UiProvider env="test"><Harness matches={documents(2)} onPick={onPick} /></UiProvider>);

        await userEvent.type(input(), 'doc{Enter}');

        expect(onPick).toHaveBeenCalledWith('id0');
    });

    it('picks the match the arrow keys are on', async () => {
        fakeScrolling();
        const onPick = vi.fn();
        render(<UiProvider env="test"><Harness matches={documents(3)} onPick={onPick} /></UiProvider>);

        await userEvent.type(input(), 'doc{ArrowDown}{ArrowDown}{Enter}');

        expect(onPick).toHaveBeenCalledExactlyOnceWith('id1');
    });

    it('picks the first match again when typing goes on after the arrow keys', async () => {
        fakeScrolling();
        const onPick = vi.fn();
        render(<UiProvider env="test"><Harness matches={documents(3)} onPick={onPick} /></UiProvider>);

        await userEvent.type(input(), 'do{ArrowDown}{ArrowDown}c{Enter}');

        expect(onPick).toHaveBeenCalledExactlyOnceWith('id0');
    });

    it('closes the list when the field is left', async () => {
        render(<UiProvider env="test"><Harness matches={documents(1)} onPick={vi.fn()} /></UiProvider>);

        await userEvent.type(input(), 'doc');
        await userEvent.tab();

        expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });

    it('opens the list again on a click into the field after a pick', async () => {
        render(<UiProvider env="test"><Harness matches={documents(1)} onPick={vi.fn()} /></UiProvider>);

        await userEvent.type(input(), 'doc');
        await userEvent.click(screen.getByRole('option'));
        await userEvent.click(input());

        expect(screen.getByRole('status')).toHaveTextContent('1 match');
    });

    it('closes the list on Escape and opens it again on typing', async () => {
        render(<UiProvider env="test"><Harness matches={documents(1)} onPick={vi.fn()} /></UiProvider>);

        await userEvent.type(input(), 'd{Escape}');
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
        await userEvent.type(input(), 'o');

        expect(screen.getByRole('status')).toHaveTextContent('1 match');
    });

    it('lists ten matches and counts the rest', async () => {
        render(<UiProvider env="test"><Harness matches={documents(13)} onPick={vi.fn()} /></UiProvider>);

        await userEvent.type(input(), 'doc');

        expect(screen.getAllByRole('option')).toHaveLength(10);
        expect(screen.getByText('3 more, type further to narrow')).toBeInTheDocument();
    });
});
