import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import { NodePanel } from './NodePanel.js';

const kb: KnowledgeBase = {
    id: 'dev',
    linkId: 'development',
    level: 'READER',
    source: 'GIT',
    git: { webUrl: 'https://github.com/jdoe/kb', branch: 'main', contentRoot: 'content/' }
};

const doc: GraphNode = {
    id: 'kb:development/content/a.md',
    kind: 'doc',
    kb: 'development',
    docId: 'content/a.md',
    title: 'A',
    metadata: { type: 'spec', tags: ['a'] },
    computed: { area: 'specs' },
    in: 2,
    out: 1
};

const setup = (node: GraphNode, knowledgeBase?: KnowledgeBase, folder?: string) => {
    const handlers = { onFolderChange: vi.fn(), onShowAround: vi.fn(), onPreview: vi.fn(), onClose: vi.fn() };
    render(
        <UiProvider env="test">
            <NodePanel node={node} knowledgeBase={knowledgeBase} folder={folder} {...handlers} />
        </UiProvider>
    );
    return handlers;
};

describe('<NodePanel />', () => {
    it('shows a document with its share and GitHub links', () => {
        setup(doc, kb);

        expect(screen.getByRole('heading', { name: 'A' })).toBeInTheDocument();
        expect(screen.getByText('content/a.md', { selector: 'code' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Open in OpenKnowledge' }))
            .toHaveAttribute('href', 'openknowledge://share?url=https%3A%2F%2Fgithub.com%2Fjdoe%2Fkb%2Fblob%2Fmain%2Fcontent%2Fa.md');
        expect(screen.getByRole('link', { name: 'Open on GitHub' }))
            .toHaveAttribute('href', 'https://github.com/jdoe/kb/blob/main/content/a.md');
    });

    it('opens locally once the knowledge base has a folder', () => {
        setup(doc, kb, '/kb');

        expect(screen.getByRole('link', { name: 'Open in OpenKnowledge' }))
            .toHaveAttribute('href', 'openknowledge://open?project=%2Fkb&doc=a');
        expect(screen.getByLabelText('Local folder of development')).toHaveValue('/kb');
    });

    it('saves, clears and forgets the folder', async () => {
        expect.assertions(3);
        const { onFolderChange } = setup(doc, kb, '/old');
        const input = screen.getByLabelText('Local folder of development');

        await userEvent.clear(input);
        await userEvent.type(input, ' /new ');
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        await userEvent.clear(input);
        await userEvent.click(screen.getByRole('button', { name: 'Save' }));
        await userEvent.click(screen.getByRole('button', { name: 'Forget' }));

        expect(onFolderChange).toHaveBeenNthCalledWith(1, '/new');
        expect(onFolderChange).toHaveBeenNthCalledWith(2, undefined);
        expect(onFolderChange).toHaveBeenNthCalledWith(3, undefined);
    });

    it('marks a missing node and links nowhere', () => {
        setup({ id: 'gone', kind: 'missing', kb: 'development', docId: 'gone.md', reason: 'missing' }, kb);

        expect(screen.getByText('gone.md (missing)')).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('says a hidden node cannot be read and offers no folder', () => {
        setup({ id: 'kb:loxone', kind: 'hidden', kb: 'loxone' });

        expect(screen.getByRole('heading', { name: 'loxone' })).toBeInTheDocument();
        expect(screen.getByText('You may not read this knowledge base.')).toBeInTheDocument();
        expect(screen.queryByLabelText(/Local folder/)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Show neighbourhood' })).not.toBeInTheDocument();
    });

    it('shows an external link with its URL, who links to it and a new tab to open it', () => {
        setup({ id: 'https://github.com/jdoe/kb/pull/12', kind: 'external', in: 3 });

        expect(screen.getByRole('heading', { name: 'kb/12' })).toBeInTheDocument();
        expect(screen.getByText('https://github.com/jdoe/kb/pull/12', { selector: 'code' })).toBeInTheDocument();
        expect(screen.getByText('Linked from').nextElementSibling).toHaveTextContent('3');
        expect(screen.getByRole('link', { name: 'Open on GitHub' })).toHaveAttribute('href', 'https://github.com/jdoe/kb/pull/12');
        expect(screen.getByRole('link', { name: 'Open on GitHub' })).toHaveAttribute('target', '_blank');
        expect(screen.queryByText('Knowledge base')).not.toBeInTheDocument();
        expect(screen.queryByLabelText(/Local folder/)).not.toBeInTheDocument();
        expect(screen.getAllByRole('button').map(button => button.getAttribute('aria-label') ?? button.textContent)).toEqual(['Close']);
    });

    it('does not offer to open an external link of another scheme', () => {
        setup({ id: 'obsidian://open?file=a', kind: 'external', in: 1 });

        expect(screen.getByRole('heading', { name: 'obsidian://open?file=a' })).toBeInTheDocument();
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('asks for the neighbourhood and closes', async () => {
        expect.assertions(2);
        const { onShowAround, onClose } = setup(doc, kb);

        await userEvent.click(screen.getByRole('button', { name: 'Show neighbourhood' }));
        await userEvent.click(screen.getByRole('button', { name: 'Close' }));

        expect(onShowAround).toHaveBeenCalledTimes(1);
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
