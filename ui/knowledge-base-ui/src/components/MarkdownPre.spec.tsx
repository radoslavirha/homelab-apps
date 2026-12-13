import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MarkdownPre } from './MarkdownPre.js';

vi.mock('./MermaidDiagram.js', () => ({
    MermaidDiagram: ({ source }: { source: string }) => <figure data-testid="diagram">{source}</figure>
}));

describe('<MarkdownPre />', () => {
    it('draws a mermaid fence, without its closing line break', () => {
        render(<MarkdownPre><code className="language-mermaid">{'flowchart LR\n'}</code></MarkdownPre>);

        expect(screen.getByTestId('diagram').textContent).toBe('flowchart LR');
    });

    it('keeps any other code block as written', () => {
        render(<MarkdownPre><code className="language-ts">const a = 1;</code></MarkdownPre>);

        expect(screen.queryByTestId('diagram')).not.toBeInTheDocument();
        expect(screen.getByText('const a = 1;').closest('pre')).not.toBeNull();
    });
});
