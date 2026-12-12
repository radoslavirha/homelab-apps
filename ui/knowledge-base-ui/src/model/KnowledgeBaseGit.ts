/** Where a git knowledge base is published. */
export interface KnowledgeBaseGit {
    /** The repository's web page. */
    readonly webUrl: string;
    /** The branch the API reads. */
    readonly branch: string;
    /** The id prefix of the content root, e.g. `content/`. */
    readonly contentRoot?: string;
}
