/**
 * The convention a knowledge base's content follows, which decides the path rules and the
 * frontmatter keys the generic layer applies. Unset: no convention beyond the schemas.
 */
export enum KnowledgeBaseLayout {
    /** An OKF v0.3 bundle: `index.md` and `log.md` at any level, and dot-files and dot-folders, are not indexed. */
    OkfV03 = 'OKF_V0_3'
}
