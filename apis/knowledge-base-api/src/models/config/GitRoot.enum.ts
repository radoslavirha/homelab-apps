/** The roots of a git knowledge base. */
export enum GitRoot {
    /** Indexed and writable; any structure inside. */
    Content = 'CONTENT',
    /** Indexed, never writable: generated copies of other repositories' docs. */
    Mirror = 'MIRROR'
}
