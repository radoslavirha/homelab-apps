import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { AuthConfigurationError } from '../AuthConfigurationError.js';
import { HeaderCredentialSource } from '../HeaderCredentialSource.js';
import { LocalApiKeyVerifierSchema } from '../schemas/auth.schema.js';
import { VerifierType } from '../VerifierType.js';
import { LOCAL_API_KEY_ISSUER, LocalApiKeyVerifier } from './LocalApiKeyVerifier.js';

const verifierWith = (users: Record<string, unknown>): LocalApiKeyVerifier =>
    new LocalApiKeyVerifier(LocalApiKeyVerifierSchema.parse({ type: VerifierType.LocalApiKey, users }).users);

const inline = (value: string, roles: string[] = ['kb.reader']) => ({ key: { source: 'value', value }, roles });

const fromFile = (path: string) => ({ key: { source: 'file', path }, roles: ['kb.reader'] });

describe('LocalApiKeyVerifier', () => {
    let directory: string;

    beforeAll(() => {
        directory = mkdtempSync(join(tmpdir(), 'local-api-key-'));
        writeFileSync(join(directory, 'jdoe'), 'file-key\n');
        writeFileSync(join(directory, 'blank'), ' \n');
    });

    afterAll(() => {
        rmSync(directory, { recursive: true, force: true });
    });

    it('admits the user whose key is sent, under that name and roles', async () => {
        expect.assertions(1);

        const verifier = verifierWith({
            jdoe: inline('first-key'),
            mcp: { ...inline('second-key', ['kb.reader', 'kb.editor']), subjectKind: 'service' }
        });
        const credential = verifier.extract(new HeaderCredentialSource({ Authorization: 'Bearer second-key' }));

        expect(await verifier.verify(credential ?? '')).toEqual({
            reason: 'ok',
            principal: { subject: 'mcp', kind: 'service', roles: ['kb.reader', 'kb.editor'], issuer: LOCAL_API_KEY_ISSUER }
        });
    });

    it('reads a key from a file, ignoring the trailing newline', async () => {
        expect.assertions(1);

        const outcome = await verifierWith({ jdoe: fromFile(join(directory, 'jdoe')) }).verify('file-key');

        expect(outcome).toHaveProperty('principal.subject', 'jdoe');
    });

    it('refuses an unknown key as invalid, without repeating it', async () => {
        expect.assertions(2);

        const outcome = await verifierWith({ jdoe: inline('first-key') }).verify('wrong-key');

        expect(outcome).toHaveProperty('reason', 'invalid');
        expect(JSON.stringify(outcome)).not.toContain('wrong-key');
    });

    it.each([
        ['no header', {}],
        ['another scheme', { Authorization: 'Basic first-key' }]
    ])('reports %s as missing', async (_label, headers: Record<string, string>) => {
        expect.assertions(1);

        const verifier = verifierWith({ jdoe: inline('first-key') });
        const outcome = await verifier.verify(verifier.extract(new HeaderCredentialSource(headers)) ?? '');

        expect(outcome).toEqual({ reason: 'missing' });
    });

    it('hands out a copy of the roles, so a caller cannot change the configuration', async () => {
        expect.assertions(1);

        const verifier = verifierWith({ jdoe: inline('first-key') });
        const first = await verifier.verify('first-key');
        (first as unknown as { principal: { roles: string[] } }).principal.roles.push('kb.admin');

        expect(await verifier.verify('first-key')).toHaveProperty('principal.roles', ['kb.reader']);
    });

    it('cannot be built when a key file is missing', () => {
        expect(() => verifierWith({ jdoe: fromFile(join(directory, 'absent')) })).toThrow(AuthConfigurationError);
    });

    it('cannot be built when a key file is empty', () => {
        expect(() => verifierWith({ jdoe: fromFile(join(directory, 'blank')) })).toThrow(/user 'jdoe' is empty/);
    });

    it('answers a refused caller with the bearer challenge', () => {
        expect(verifierWith({ jdoe: inline('first-key') }).challenge(true)).toBe('Bearer error="invalid_token"');
    });
});
