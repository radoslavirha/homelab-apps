import { describe, expect, it } from 'vitest';
import { MigrationOrderCheck } from './MigrationOrderCheck.js';
import { MigrationOrderError } from './MigrationOrderError.js';

describe('MigrationOrderCheck', () => {
    const check = new MigrationOrderCheck();

    it('Should pass when nothing is applied yet', () => {
        expect(() => check.assert([], ['2026.01.01.a', '2026.01.02.b'])).not.toThrow();
    });

    it('Should pass when every pending migration sorts after the last applied one', () => {
        expect(() => check.assert(['2026.01.02.b', '2026.01.01.a'], ['2026.01.03.c'])).not.toThrow();
    });

    it('Should name every pending migration that sorts before the last applied one', () => {
        expect(() => check.assert(['2026.01.01.a', '2026.01.03.c'], ['2026.01.02.b', '2026.01.04.d', '2026.01.00.z']))
            .toThrow(expect.objectContaining({
                constructor: MigrationOrderError,
                outOfOrder: ['2026.01.02.b', '2026.01.00.z'],
                lastApplied: '2026.01.03.c'
            }));
    });

    it('Should compare by code units, not by locale', () => {
        // Upper case sorts before lower case in code units; a locale compare would put 'b' first.
        expect(() => check.assert(['2026.01.01.b'], ['2026.01.01.B'])).toThrow(MigrationOrderError);
    });
});
