import type { GraphPalette } from './GraphPalette.js';

/**
 * Colours of the graph, light and dark. The values are OpenKnowledge's default theme
 * (its chart and identity colours for folders), converted from OKLCH to hex.
 */
export class GraphTheme {
    public static readonly LIGHT: GraphPalette = {
        dark: false,
        background: '#ffffff',
        foreground: '#0a0a0a',
        muted: '#707070',
        selected: '#006f4b',
        missing: '#bb0003',
        folders: ['#3581f6', '#3a8f42', '#be7200', '#7457d1', '#db2b33', '#00d3f2', '#ff8904', '#fb64b6']
    };

    public static readonly DARK: GraphPalette = {
        dark: true,
        background: '#181818',
        foreground: '#fafafa',
        muted: '#a1a1a1',
        selected: '#00d492',
        missing: '#ff7c7d',
        folders: ['#6da5fb', '#70bd73', '#eca342', '#a490ff', '#ff6661', '#00d3f2', '#ff8904', '#fb64b6']
    };

    public palette(dark: boolean): GraphPalette {
        return dark ? GraphTheme.DARK : GraphTheme.LIGHT;
    }

    /** The same folder gets the same colour on every load: FNV-1a of the key picks it. */
    public folderColour(palette: GraphPalette, folder: string): string {
        let hash = 0x811c9dc5;
        for (let index = 0; index < folder.length; index++) {
            hash ^= folder.charCodeAt(index);
            hash = Math.imul(hash, 0x01000193);
        }
        return palette.folders[(hash >>> 0) % palette.folders.length];
    }

    /** `#rrggbb` with an alpha appended; anything else is returned as it is. */
    public withAlpha(colour: string, alpha: number): string {
        if (!/^#[0-9a-f]{6}$/i.test(colour)) return colour;
        const byte = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
        return `${colour}${byte.toString(16).padStart(2, '0')}`;
    }
}
