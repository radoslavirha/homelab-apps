import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
    beforeAll(() => {
        HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
        HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.unstubAllGlobals();
    });

    it('follows a link of a diagram to its document, and back', async () => {
        expect.assertions(2);
        vi.stubGlobal('matchMedia', () => Object.assign(new EventTarget(), { matches: false }));
        vi.spyOn(MermaidRenderer.prototype, 'render').mockResolvedValue({
            svg: '<svg><a xlink:href="other.md"><text>Other</text></a></svg>',
            width: 100
        });
        render(<DocumentPreview client={client} node={first} graph={graph} onClose={vi.fn()} />);

        await userEvent.click(await screen.findByRole('link', { hidden: true }));
        expect(await screen.findByText('The other one.')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Back', hidden: true }));
        expect(await screen.findByRole('link', { hidden: true })).toBeInTheDocument();
    });
});
