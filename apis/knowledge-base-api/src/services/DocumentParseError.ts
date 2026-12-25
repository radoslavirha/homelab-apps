/**
 * One text could not be processed: it took too long, needed too much memory, or its parser threw.
 * The same text fails again, so it is refused or skipped, never retried. The message is the
 * predicate of a sentence whose subject is the text ("takes longer than …").
 */
export class DocumentParseError extends Error {
    public override readonly name = 'DocumentParseError';
}
