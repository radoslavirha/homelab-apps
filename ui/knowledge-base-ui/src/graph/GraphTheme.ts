import type { GraphPalette } from './GraphPalette.js';

/**
 * Colours of the graph, light and dark: documents in a muted tint of their knowledge base, and one
 * bright blue for what the reader points at.
 */
export class GraphTheme {
    public static readonly LIGHT: GraphPalette = {
        dark: false,
        background: '#ffffff',
        foreground: '#0a0a0a',
        muted: '#707070',
        highlight: '#0969da',
        missing: '#bb0003',
        tints: ['#5c7f66', '#8a6f45', '#85607f', '#8f6258', '#6c7342', '#5f6f7f']
    };

    public static readonly DARK: GraphPalette = {
        dark: true,
        background: '#181818',
        foreground: '#fafafa',
        muted: '#a1a1a1',
        highlight: '#3b9dff',
        missing: '#ff7c7d',
        tints: ['#7f9c86', '#b0976f', '#a5839f', '#b08377', '#949b6c', '#8493a6']
    };

    public palette(dark: boolean): GraphPalette {
        return dark ? GraphTheme.DARK : GraphTheme.LIGHT;
    }

    /** The tint of the knowledge base at this place in the sorted list of them. */
    public tint(palette: GraphPalette, index: number): string {
        return palette.tints[index % palette.tints.length];
    }

    /** `#rrggbb` with an alpha appended; anything else is returned as it is. */
    public withAlpha(colour: string, alpha: number): string {
        if (!/^#[0-9a-f]{6}$/i.test(colour)) return colour;
        const byte = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
        return `${colour}${byte.toString(16).padStart(2, '0')}`;
    }
}
