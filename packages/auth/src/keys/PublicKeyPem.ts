import { createPublicKey, type KeyObject } from 'node:crypto';

/**
 * Tells whether a configured text is a public key that can verify an algorithm.
 *
 * `StaticKeySource` imports the key on the first request, which is too late to
 * report a typing error: the service would be healthy and refuse everybody.
 */
export class PublicKeyPem {
    /** The only form `jose` imports, and only at the very start of the text. */
    private static readonly HEADER = '-----BEGIN PUBLIC KEY-----';

    /** `jose` refuses to verify with a shorter RSA key. */
    private static readonly MIN_RSA_BITS = 2048;

    private static readonly CURVES: Readonly<Record<string, string>> = {
        ES256: 'prime256v1',
        ES384: 'secp384r1',
        ES512: 'secp521r1'
    };

    /**
     * The header is checked first because `createPublicKey` takes more than a public
     * key: it derives one from a private key, which has no place in a configuration,
     * and reads one from a certificate, which `jose` does not.
     */
    public static fits(value: string, algorithm: string): boolean {
        if (!value.startsWith(PublicKeyPem.HEADER)) {
            return false;
        }

        try {
            return PublicKeyPem.verifies(createPublicKey(value), algorithm);
        } catch {
            return false;
        }
    }

    private static verifies({ asymmetricKeyType: type, asymmetricKeyDetails: details }: KeyObject, algorithm: string): boolean {
        if (algorithm.startsWith('RS') || algorithm.startsWith('PS')) {
            return type === 'rsa' && (details?.modulusLength ?? 0) >= PublicKeyPem.MIN_RSA_BITS;
        }

        if (algorithm.startsWith('ES')) {
            return type === 'ec' && details?.namedCurve === PublicKeyPem.CURVES[algorithm];
        }

        return type === 'ed25519';
    }
}
