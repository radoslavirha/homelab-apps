/**
 * The kind of arrangement a repository declares in `kb.yaml` `layout`. Its version comes from the
 * content itself and picks the rule set (`KnowledgeBaseLayout`).
 */
export enum KnowledgeBaseLayoutKind {
    /** An OKF bundle: the version is `okf_version` in the content root's `index.md`. */
    Okf = 'OKF'
}
