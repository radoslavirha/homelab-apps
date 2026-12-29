import { describe, expect, it } from 'vitest';
import { SignalSchemaFactory } from './SignalSchemaFactory.js';

describe('SignalSchemaFactory', () => {
    const schema = SignalSchemaFactory.create('traces');

    describe('a signal that is on', () => {
        it.each([
            'http://collector.example.com:4318/v1/traces',
            'https://collector.example.com/otlp/v1/traces'
        ])('Should accept %s', (url) => {
            const config = { enabled: true, exporter: { url } };

            expect(schema.parse(config)).toEqual(config);
        });

        it.each([
            ['an empty text', ''],
            ['no address', 'not a url'],
            ['an address without a scheme', 'collector.example.com:4318'],
            ['another protocol', 'ftp://collector.example.com/v1/traces']
        ])('Should refuse %s with one message and without throwing', (_label, url) => {
            const result = schema.safeParse({ enabled: true, exporter: { url } });

            expect(result.error?.issues).toEqual([
                expect.objectContaining({ path: ['exporter', 'url'], message: 'must be an http or https address' })
            ]);
        });

        it.each([
            'http://collector.example.com:4318',
            'http://collector.example.com:4318/',
            'http://collector.example.com:4318?tenant=a'
        ])('Should refuse %s, which has no path', (url) => {
            const result = schema.safeParse({ enabled: true, exporter: { url } });

            expect(result.error?.issues).toEqual([
                expect.objectContaining({
                    path: ['exporter', 'url'],
                    message: 'needs a path, which is usually `/v1/traces`'
                })
            ]);
        });

        it('Should name the exporter when it is missing', () => {
            const result = schema.safeParse({ enabled: true });

            expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['exporter'] })]);
        });
    });

    describe('a signal that is off', () => {
        it.each([
            ['no key at all', {}],
            ['enabled: false', { enabled: false }],
            ['an address that is not checked', { enabled: false, exporter: { url: 'not a url' } }],
            ['an address and no enabled', { exporter: { url: 'not a url' } }]
        ])('Should accept %s', (_label, config) => {
            expect(schema.parse(config)).toEqual(config);
        });
    });

    it('Should refuse an enabled that is no boolean', () => {
        const result = schema.safeParse({ enabled: 'yes', exporter: { url: 'http://collector.example.com/v1/traces' } });

        expect(result.error?.issues).toEqual([expect.objectContaining({ path: ['enabled'] })]);
    });
});
