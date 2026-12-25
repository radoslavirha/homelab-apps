/**
 * Stand-ins for what Mantine needs and jsdom lacks. For the `test-setup.ts` of a UI, never for the app itself.
 * The system asks for light, and nothing ever changes its size.
 */
class ResizeObserverStandIn implements ResizeObserver {
    public observe(): void { /* nothing to report */ }

    public unobserve(): void { /* nothing to report */ }

    public disconnect(): void { /* nothing to report */ }
}

// `globalThis`, because a spec that asks for the `node` environment runs the same setup file without a `window`.
globalThis.ResizeObserver ??= ResizeObserverStandIn;
globalThis.matchMedia ??= (query: string): MediaQueryList => Object.assign(new EventTarget(), {
    matches: false,
    media: query,
    onchange: null,
    addListener: () => undefined,
    removeListener: () => undefined
});
