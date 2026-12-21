/** The system's colour scheme, which the ui-kit styles follow: dark unless it asks for light. */
export class ColorScheme {
    private static readonly LIGHT_QUERY = '(prefers-color-scheme: light)';

    public readonly isLight = (): boolean => window.matchMedia(ColorScheme.LIGHT_QUERY).matches;

    public readonly subscribe = (changed: () => void): (() => void) => {
        const query = window.matchMedia(ColorScheme.LIGHT_QUERY);
        query.addEventListener('change', changed);
        return () => query.removeEventListener('change', changed);
    };
}
