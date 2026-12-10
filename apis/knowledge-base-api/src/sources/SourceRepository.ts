/** Where a source's documents are published: the repository, the branch it reads and its web page. */
export interface SourceRepository {
    /** `owner/name`. */
    readonly name: string;
    readonly branch: string;
    readonly webUrl: string;
}
