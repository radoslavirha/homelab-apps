import { describe, expect, it } from 'vitest';
import { RuntimeConfigError } from './errors.js';

describe('RuntimeConfigError', () => {
    describe('hintFor', () => {
        it.each([
            ['not-found', 'Create public/config.json, or mount it as a ConfigMap at /usr/share/nginx/html/config.json.'],
            ['web-page', 'In development, copy public/config.example.json to public/config.json. On a server, nginx must serve config.json before the SPA catch-all.'],
            ['not-json', 'config.json was served, but it is cut off or has a syntax error.'],
            ['invalid', 'config.json was loaded but does not match the schema in src/runtime/RuntimeConfig.ts.'],
            ['network', 'The config request never completed — check the dev server or the network.']
        ] as const)('says what to do when the reason is %s', (reason, hint) => {
            expect(RuntimeConfigError.hintFor(new RuntimeConfigError(reason, 'boom'))).toBe(hint);
        });

        it.each([
            ['another error', new Error('boom')],
            ['a rejection that is no error', 'boom'],
            ['nothing', undefined]
        ])('has no advice for %s', (_, error) => {
            expect(RuntimeConfigError.hintFor(error)).toBeUndefined();
        });
    });
});
