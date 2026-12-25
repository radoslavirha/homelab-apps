/** The text of a markdown document, as the preview reads it. */
export class MarkdownDocument {
    private static readonly FRONTMATTER = /^\uFEFF?---[ \t]*\r?\n(?:[\s\S]*?\r?\n)??---[ \t]*(?:\r?\n|$)/;

    /** The content without its leading `---` frontmatter block. */
    public body(content: string): string {
        return content.replace(MarkdownDocument.FRONTMATTER, '');
    }
}
