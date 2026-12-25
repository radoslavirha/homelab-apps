import { describe, expect, it } from 'vitest';
import { RoleMapping } from './RoleMapping.js';

const LEVELS = ['READER', 'EDITOR'] as const;

type Level = typeof LEVELS[number];

describe('RoleMapping', () => {
    describe('ROLE_LIST_SCHEMA', () => {
        it('reads a single string as a list of one', () => {
            expect(RoleMapping.ROLE_LIST_SCHEMA.parse('app.reader')).toEqual(['app.reader']);
        });

        it('keeps a list as it is', () => {
            expect(RoleMapping.ROLE_LIST_SCHEMA.parse(['app.reader', 'other.reader'])).toEqual(['app.reader', 'other.reader']);
        });

        it('refuses an empty list and an empty role', () => {
            expect(RoleMapping.ROLE_LIST_SCHEMA.safeParse([]).success).toBe(false);
            expect(RoleMapping.ROLE_LIST_SCHEMA.safeParse('').success).toBe(false);
            expect(RoleMapping.ROLE_LIST_SCHEMA.safeParse(['app.reader', '']).success).toBe(false);
        });
    });

    describe('schema', () => {
        const schema = RoleMapping.schema(LEVELS);

        it('maps every level, string or list', () => {
            expect(schema.parse({ READER: 'app.reader', EDITOR: ['app.editor', 'svc.editor'] }))
                .toEqual({ READER: ['app.reader'], EDITOR: ['app.editor', 'svc.editor'] });
        });

        it('describes a level when given a description', () => {
            expect(RoleMapping.schema(LEVELS, { READER: 'Reads.' }).shape.READER.description).toBe('Reads.');
        });

        it('requires every level unless made partial', () => {
            expect(schema.safeParse({ READER: 'app.reader' }).success).toBe(false);
            expect(schema.partial().parse({ READER: 'app.reader' })).toEqual({ READER: ['app.reader'] });
        });
    });

    describe('holds', () => {
        const mapping = new RoleMapping<Level>({ READER: ['app.reader', 'svc.reader'], EDITOR: ['app.editor'] });

        it('holds a level when any of its roles is in the token', () => {
            expect(mapping.holds({ roles: ['svc.reader'] }, 'READER')).toBe(true);
        });

        it('applies no hierarchy: an editor role alone does not grant READER', () => {
            expect(mapping.holds({ roles: ['app.editor'] }, 'READER')).toBe(false);
        });

        it('holds no level the mapping leaves out', () => {
            expect(new RoleMapping<Level>({ READER: ['app.reader'] }).holds({ roles: ['app.editor'] }, 'EDITOR')).toBe(false);
        });
    });

    describe('levelsOf', () => {
        const mapping = new RoleMapping<Level>({ READER: ['app.reader'], EDITOR: ['app.editor'] });

        it('lists every level held', () => {
            expect(mapping.levelsOf({ roles: ['app.reader', 'app.editor'] })).toEqual(['READER', 'EDITOR']);
        });

        it('is empty for a caller holding none', () => {
            expect(mapping.levelsOf({ roles: ['unrelated'] })).toEqual([]);
        });
    });

    describe('roles', () => {
        it('lists every role once', () => {
            expect(new RoleMapping({ READER: ['app.reader', 'svc.all'], EDITOR: ['svc.all'], ADMIN: undefined }).roles()).toEqual(['app.reader', 'svc.all']);
        });
    });
});
