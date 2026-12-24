import { describe, expect, it } from 'vitest';
import { ZoomLimit } from './ZoomLimit.js';

const limit = new ZoomLimit();
const square = (size: number): { x: [number, number]; y: [number, number] } => ({ x: [0, size], y: [-size, 0] });

describe('ZoomLimit', () => {
    it('is half the scale the graph fits at, on the side that is tighter', () => {
        expect(limit.of(square(1000), 1088, 588, 44)).toBeCloseTo(0.25);
        expect(limit.of(square(1000), 288, 588, 44)).toBeCloseTo(0.1);
    });

    it('never forces a small graph past its natural size', () => {
        expect(limit.of(square(10), 1088, 588, 44)).toBe(1);
    });

    it('is the minimum of the library when nothing is drawn or the canvas has no room', () => {
        expect(limit.of(null, 1088, 588, 44)).toBe(ZoomLimit.NONE);
        expect(limit.of(square(1000), 40, 40, 44)).toBe(ZoomLimit.NONE);
    });
});
