/**
 * The settings of a knowledge base at a revision cannot be used. A revision never changes, so
 * asking again gives the same answer, unlike a source that did not respond.
 */
export class InvalidSettingsError extends Error {
    public override readonly name = 'InvalidSettingsError';
}
