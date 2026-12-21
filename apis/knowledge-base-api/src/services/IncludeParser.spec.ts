import { BadRequest } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { IncludeParser } from './IncludeParser.js';

describe('IncludeParser', () => {
    let parser: IncludeParser;
    beforeEach(PlatformTest.create);
    beforeEach(() => {
        parser = PlatformTest.get<IncludeParser>(IncludeParser);
    });
    afterEach(PlatformTest.reset);

    const all = ['metadata', 'computed', 'external'] as const;

    it('gives a boolean per allowed value', () => {
        expect(parser.parse('metadata, external', all)).toEqual({ metadata: true, computed: false, external: true });
    });

    it('gives all false for nothing', () => {
        expect(parser.parse(undefined, all)).toEqual({ metadata: false, computed: false, external: false });
        expect(parser.parse('', all)).toEqual({ metadata: false, computed: false, external: false });
    });

    it('rejects an unknown value with the list of allowed ones', () => {
        expect(() => parser.parse('metadata,nope', all)).toThrow(new BadRequest('Unknown include: nope. Use metadata or computed or external.'));
    });

    it('rejects a value that is allowed elsewhere but not here', () => {
        expect(() => parser.parse('external', ['metadata', 'computed'])).toThrow(new BadRequest('Unknown include: external. Use metadata or computed.'));
    });
});
