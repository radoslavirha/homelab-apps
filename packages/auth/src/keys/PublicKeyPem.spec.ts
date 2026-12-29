import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { PublicKeyPem } from './PublicKeyPem.js';

const spki = (key: KeyObject): string => key.export({ type: 'spki', format: 'pem' }).toString();

const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });
const p256 = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const p384 = generateKeyPairSync('ec', { namedCurve: 'P-384' });
const p521 = generateKeyPairSync('ec', { namedCurve: 'P-521' });
const ed25519 = generateKeyPairSync('ed25519');

describe('PublicKeyPem.fits', () => {
    it.each([
        ['RS256', rsa.publicKey],
        ['RS512', rsa.publicKey],
        ['PS384', rsa.publicKey],
        ['ES256', p256.publicKey],
        ['ES384', p384.publicKey],
        ['ES512', p521.publicKey],
        ['EdDSA', ed25519.publicKey],
        ['Ed25519', ed25519.publicKey]
    ])('accepts the key %s is verified with', (algorithm, key) => {
        expect(PublicKeyPem.fits(spki(key), algorithm)).toBe(true);
    });

    it.each([
        ['RS256', 'an elliptic curve key', p256.publicKey],
        ['ES256', 'an RSA key', rsa.publicKey],
        ['ES256', 'a key on another curve', p384.publicKey],
        ['EdDSA', 'an elliptic curve key', p256.publicKey],
        ['RS256', 'an RSA key that is too short', generateKeyPairSync('rsa', { modulusLength: 1024 }).publicKey]
    ])('refuses for %s %s', (algorithm, _label, key) => {
        expect(PublicKeyPem.fits(spki(key), algorithm)).toBe(false);
    });

    it.each([
        ['a plain text', 'not a pem'],
        ['a PEM frame around nothing readable', '-----BEGIN PUBLIC KEY-----\nAAAA\n-----END PUBLIC KEY-----\n'],
        ['a private key', rsa.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()],
        ['the older PKCS#1 form', rsa.publicKey.export({ type: 'pkcs1', format: 'pem' }).toString()],
        ['a key with a space in front of it, which jose does not read', ` ${spki(rsa.publicKey)}`]
    ])('refuses %s', (_label, value) => {
        expect(PublicKeyPem.fits(value, 'RS256')).toBe(false);
    });
});
