/** The roots of a knowledge base's source. */
export enum SourceRoot {
    /** Indexed and writable; any structure inside. */
    Content = 'CONTENT',
    /** Indexed, never writable: generated copies of other repositories' docs. */
    Mirror = 'MIRROR'
}
