import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useMantineColorScheme } from '@mantine/core';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import { MermaidRenderer } from '../services/MermaidRenderer.js';
import { DiagramLinkContext } from './DiagramLinkContext.js';
import { MermaidDiagram } from './MermaidDiagram.js';

const svg = '<svg viewBox="0 0 1000 100"><a xlink:href="other.md"><text>Other</text></a></svg>';

const follow = vi.fn();

const DarkButton = () => {
    const { setColorScheme } = useMantineColorScheme();
    return <button type="button" onClick={() => setColorScheme('dark')}>Dark</button>;
};

const setup = () => render(
    <UiProvider env="test">
        <DiagramLinkContext.Provider value={{ kind: () => 'document', follow }}>
            <MermaidDiagram source="flowchart LR" />
        </DiagramLinkContext.Provider>
        <DarkButton />
    </UiProvider>
);

/** The column the diagram is fitted to; jsdom lays nothing out. */
const columnWidth = (width: number) => vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(width);

describe('<MermaidDiagram />', () => {
    beforeEach(() => {
        vi.spyOn(MermaidRenderer.prototype, 'render').mockResolvedValue({ svg, width: 1000 });
    });

    afterEach(() => {
        vi.restoreAllMocks();
        window.localStorage.clear();
        follow.mockReset();
    });

    it('shows its source until it is drawn', async () => {
        expect.assertions(3);
        setup();

        expect(screen.getByText('flowchart LR')).toBeInTheDocument();
        expect(await screen.findByRole('link')).toBeInTheDocument();
        expect(screen.queryByText('flowchart LR')).not.toBeInTheDocument();
    });

    it('is drawn again when the reader changes the theme', async () => {
        expect.assertions(2);
        setup();
        await screen.findByRole('link');
        expect(MermaidRenderer.prototype.render).toHaveBeenLastCalledWith('flowchart LR', true);

        await userEvent.click(screen.getByRole('button', { name: 'Dark' }));

        expect(MermaidRenderer.prototype.render).toHaveBeenLastCalledWith('flowchart LR', false);
    });

    it('shows the reason and the source of a diagram that cannot be drawn', async () => {
        expect.assertions(2);
        vi.mocked(MermaidRenderer.prototype.render).mockRejectedValue(new Error('Parse error on line 1'));
        setup();

        expect(await screen.findByRole('alert')).toHaveTextContent('Parse error on line 1');
        expect(screen.getByText('flowchart LR')).toBeInTheDocument();
    });

    it('asks the preview to follow a document link, by click and by Enter', async () => {
        expect.assertions(3);
        setup();
        const link = await screen.findByRole('link');

        await userEvent.click(link);
        link.focus();
        await userEvent.keyboard('{Enter}');

        expect(follow).toHaveBeenCalledTimes(2);
        expect(follow).toHaveBeenCalledWith('other.md');
        expect(link.hasAttribute('xlink:href')).toBe(false);
    });

    it('zooms a diagram wider than its column, and fits it again', async () => {
        expect.assertions(5);
        columnWidth(400);
        const { container } = setup();
        const zoomIn = await screen.findByRole('button', { name: 'Zoom in' });
        const figure = container.querySelector('figure')!;

        expect(screen.getByRole('button', { name: 'Zoom out' })).toBeDisabled();
        await userEvent.click(zoomIn);
        expect(figure).toHaveClass('mermaid-diagram--zoomed');
        expect(Number.parseFloat(figure.style.getPropertyValue('--diagram-width'))).toBeCloseTo(600);
        await userEvent.click(screen.getByRole('button', { name: 'Zoom out' }));
        expect(figure).not.toHaveClass('mermaid-diagram--zoomed');
        await userEvent.click(zoomIn);
        await userEvent.click(screen.getByRole('button', { name: 'Fit' }));
        expect(figure).not.toHaveClass('mermaid-diagram--zoomed');
    });

    it('offers no zoom for a diagram that fits', async () => {
        expect.assertions(1);
        columnWidth(1200);
        setup();
        await screen.findByRole('link');

        expect(screen.queryByRole('button', { name: 'Zoom in' })).not.toBeInTheDocument();
    });
});
