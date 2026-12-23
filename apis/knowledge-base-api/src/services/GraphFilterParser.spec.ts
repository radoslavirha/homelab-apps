import { BadRequest } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GraphFilterParser } from './GraphFilterParser.js';

describe('GraphFilterParser', () => {
    let parser: GraphFilterParser;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        parser = PlatformTest.get<GraphFilterParser>(GraphFilterParser);
    });
    afterEach(PlatformTest.reset);

    it('parses source.key:value entries', () => {
        expect(parser.parse(['metadata.type:spec', 'computed.area:content'])).toEqual([
            { source: 'metadata', key: 'type', values: ['spec'] },
            { source: 'computed', key: 'area', values: ['content'] }
        ]);
    });

    it('takes one entry given as a string', () => {
        expect(parser.parse('metadata.type:spec')).toEqual([{ source: 'metadata', key: 'type', values: ['spec'] }]);
    });

    it('collects a repeated key as alternatives and keeps the same key of the other source apart', () => {
        expect(parser.parse(['metadata.type:spec', 'metadata.type:decision', 'metadata.type:spec', 'computed.type:x'])).toEqual([
            { source: 'metadata', key: 'type', values: ['spec', 'decision'] },
            { source: 'computed', key: 'type', values: ['x'] }
        ]);
    });

    it('splits at the first dot and the first colon after it, the value keeping the rest', () => {
        expect(parser.parse(['metadata.a.b:c:d,e.md'])).toEqual([{ source: 'metadata', key: 'a.b', values: ['c:d,e.md'] }]);
    });

    it('returns no group for nothing', () => {
        expect(parser.parse(undefined)).toEqual([]);
        expect(parser.parse([])).toEqual([]);
    });

    it.each(['type:spec', 'frontmatter.type:spec', 'metadata.type', 'metadata.:spec', 'metadata.type:', 'metadata', ''])('rejects "%s"', (entry) => {
        expect(() => parser.parse([entry])).toThrow(BadRequest);
    });
});
