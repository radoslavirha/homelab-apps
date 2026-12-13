import { describe, expect, it } from 'vitest';
import { DiagramZoom } from './DiagramZoom.js';

const zoom = new DiagramZoom();

describe('DiagramZoom', () => {
    it('steps closer from the fitted width', () => {
        expect(zoom.closer(undefined, 0.4)).toBeCloseTo(0.6);
        expect(zoom.closer(0.6, 0.4)).toBeCloseTo(0.9);
    });

    it('stops at twice the natural width', () => {
        expect(zoom.closer(1.9, 0.4)).toBe(DiagramZoom.MAX);
    });

    it('steps back the way it came, ending fitted', () => {
        const once = zoom.closer(undefined, 0.3);
        const twice = zoom.closer(once, 0.3);

        expect(zoom.further(twice, 0.3)).toBeCloseTo(once);
        expect(zoom.further(once, 0.3)).toBeUndefined();
    });
});
