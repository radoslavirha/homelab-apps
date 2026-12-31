import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import type { KnowledgeBaseApiClient } from '../api/KnowledgeBaseApiClient.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import { MermaidRenderer } from '../services/MermaidRenderer.js';
import { DocumentPreview } from './DocumentPreview.js';

const doc = (docId: string, title: string): GraphNode => ({
    id: `kb:notes/${docId}`,
    kind: 'doc',
    kb: 'notes',
    docId,
    title
});

const first = doc('content/first.md', 'First');
const other = doc('content/other.md', 'Other');
const graph: GraphModel = {
    knowledgeBases: [{ id: 'notes', linkId: 'notes', level: 'READER', source: 'GIT' }],
    nodes: [first, other],
    edges: []
};

const client = {
    getDocument: vi.fn(async (_kb: string, docId: string) => ({
        content: docId === first.docId ? '```mermaid\nflowchart LR\n```\n' : 'The other one.'
    }))
} as unknown as KnowledgeBaseApiClient;

describe('<DocumentPreview />', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('follows a link of a diagram to its document, and back', async () => {
        expect.assertions(2);
        vi.spyOn(MermaidRenderer.prototype, 'render').mockResolvedValue({
            svg: '<svg><a xlink:href="other.md"><text>Other</text></a></svg>',
            width: 100
        });
        render(
            <UiProvider env="test">
                <DocumentPreview client={client} node={first} graph={graph} onClose={vi.fn()} />
            </UiProvider>
        );

        await userEvent.click(await screen.findByRole('link'));
        expect(await screen.findByText('The other one.')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Back' }));
        expect(await screen.findByRole('link')).toBeInTheDocument();
    });

    it('is named after its document, closes with Escape and gives the focus back', async () => {
        expect.assertions(3);
        const Page = () => {
            const [opened, setOpened] = useState(false);
            return (
                <>
                    <button type="button" onClick={() => setOpened(true)}>Preview</button>
                    {opened && <DocumentPreview client={client} node={other} graph={graph} onClose={() => setOpened(false)} />}
                </>
            );
        };
        render(<UiProvider env="test"><Page /></UiProvider>);

        await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
        expect(screen.getByRole('dialog', { name: 'Other' })).toBeInTheDocument();
        await screen.findByText('The other one.');
        await userEvent.keyboard('{Escape}');

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Preview' })).toHaveFocus();
    });
});
