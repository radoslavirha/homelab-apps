import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { CSSProperties, SyntheticEvent } from 'react';
import { ColorScheme } from '../services/ColorScheme.js';
import { DiagramZoom } from '../services/DiagramZoom.js';
import { MermaidRenderer } from '../services/MermaidRenderer.js';
import type { DrawnDiagram } from '../services/MermaidRenderer.js';
import { DiagramLinkContext } from './DiagramLinkContext.js';

interface Props {
    source: string;
}

const renderer = new MermaidRenderer();
const scheme = new ColorScheme();
const zooming = new DiagramZoom();

/** One mermaid fence as a diagram; its source shows while it loads, and with the reason if it cannot be drawn. */
export const MermaidDiagram = ({ source }: Props) => {
    const light = useSyncExternalStore(scheme.subscribe, scheme.isLight);
    const figure = useRef<HTMLElement>(null);
    // Kept with its source; on a theme change the old picture stays until the new one is drawn.
    const [result, setResult] = useState<{ source: string; diagram?: DrawnDiagram; error?: string }>();
    const { diagram, error } = result?.source === source ? result : {};
    const [scaled, setScaled] = useState(false);
    // None while the diagram is fitted to the column.
    const [zoom, setZoom] = useState<number>();
    const links = useContext(DiagramLinkContext);
    const svg = useMemo(() => diagram && renderer.guardLinks(diagram.svg, links.kind), [diagram, links.kind]);

    useEffect(() => {
        let cancelled = false;
        renderer.render(source, light)
            .then(drawn => {
                if (!cancelled) setResult({ source, diagram: drawn });
            })
            .catch((reason: unknown) => {
                if (!cancelled) setResult({ source, error: reason instanceof Error ? reason.message : String(reason) });
            });
        return () => {
            cancelled = true;
        };
    }, [source, light]);

    useLayoutEffect(() => {
        if (diagram !== undefined && figure.current !== null) {
            setScaled(diagram.width > figure.current.clientWidth);
        }
    }, [diagram]);

    const follow = (event: SyntheticEvent) => {
        const href = (event.target as Element).closest('[data-preview-href]')?.getAttribute('data-preview-href');
        if (href) links.follow(href);
    };

    // How much of its natural width a fitted diagram gets, read when a button asks.
    const fit = () => (figure.current?.clientWidth ?? 0) / (diagram?.width ?? 1);

    if (diagram === undefined || svg === undefined) {
        return (
            <figure className="mermaid-diagram">
                {error === undefined ? <p className="mermaid-diagram__note">Drawing diagram…</p> : (
                    <div className="mermaid-diagram__error" role="alert">
                        <p>This diagram cannot be drawn.</p>
                        {/* Mermaid points at the failing column with a caret, so its lines are kept. */}
                        <pre>{error}</pre>
                    </div>
                )}
                <pre><code>{source}</code></pre>
            </figure>
        );
    }

    return (
        <figure
            ref={figure}
            className={zoom === undefined ? 'mermaid-diagram' : 'mermaid-diagram mermaid-diagram--zoomed'}
            style={{ '--diagram-width': `${diagram.width * (zoom ?? 1)}px` } as CSSProperties}
        >
            {scaled && (
                <div className="mermaid-diagram__zoom">
                    <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        aria-label="Zoom out"
                        disabled={zoom === undefined}
                        onClick={() => setZoom(current => current && zooming.further(current, fit()))}
                    >
                        −
                    </button>
                    <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        aria-label="Zoom in"
                        disabled={zoom === DiagramZoom.MAX}
                        onClick={() => setZoom(current => zooming.closer(current, fit()))}
                    >
                        +
                    </button>
                    <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={zoom === undefined}
                        onClick={() => setZoom(undefined)}
                    >
                        Fit
                    </button>
                </div>
            )}
            {/* Mermaid sanitises its own output under the strict security level. */}
            <div
                className="mermaid-diagram__canvas"
                onClick={follow}
                onKeyDown={event => {
                    if (event.key === 'Enter') follow(event);
                }}
                dangerouslySetInnerHTML={{ __html: svg }}
            />
        </figure>
    );
};
