/**
 * What a caller may do in one knowledge base. The code checks these levels only; each knowledge
 * base maps them to IdP roles in `knowledgeBases[].roles`, so no IdP role name is written in code.
 * Levels are independent: whether an editor may also read is the mapping's call (or the IdP's,
 * when it puts the lower roles in the token too, as Authentik does).
 */
export enum KnowledgeBaseRole {
    /** Search, read documents, read status and conventions. */
    Reader = 'READER',
    /** Create, rewrite and delete documents. */
    Editor = 'EDITOR',
    /** Start an indexing run. */
    Admin = 'ADMIN'
}
