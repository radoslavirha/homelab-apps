import { createContext } from 'react';
import type { PreviewLink } from '../services/PreviewLinks.js';

/** How a diagram asks the preview about a link of its document. */
export interface DiagramLinkHandling {
    readonly kind: (href: string) => PreviewLink['kind'];
    readonly follow: (href: string) => void;
}

/** Without a preview around it, a diagram follows no document link. */
export const DiagramLinkContext = createContext<DiagramLinkHandling>({
    kind: () => 'text',
    follow: () => undefined
});
