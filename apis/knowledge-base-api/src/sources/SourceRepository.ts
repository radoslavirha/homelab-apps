/** Where a source's documents are published: the branch it reads and the repository's web page. */
export interface SourceRepository {
    readonly branch: string;
    readonly webUrl: string;
}
