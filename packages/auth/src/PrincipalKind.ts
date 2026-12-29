/**
 * The caller classes a trust source's configuration can declare.
 *
 * An object of constants and a type of the same name, like `VerificationReason`:
 * the strings are the contract, because a configuration and a log line hold them.
 */
export const PrincipalKind = {
    Human: 'human',
    Service: 'service',
    Device: 'device'
} as const;

export type PrincipalKind = (typeof PrincipalKind)[keyof typeof PrincipalKind];
