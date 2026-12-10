/** `GET /documents`: one whole document as indexed. Only the fields the UI reads. */
export interface DocumentsGetResponseDTO {
    kb: string;
    externalId: string;
    title: string | null;
    /** The whole document as text, frontmatter included. */
    content: string;
}
