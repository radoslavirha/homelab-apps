import { createHash } from 'node:crypto';
import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { Heading, Nodes, Root } from 'mdast';
import { GithubSlugger } from '../markdown/GithubSlugger.js';
import { ChunkingMode } from '../models/ChunkingMode.enum.js';
import { MarkdownParserService } from './MarkdownParserService.js';

export interface MarkdownChunk {
    /** Position in the document. */
    readonly ord: number;
    /** Heading path, e.g. `Decisions › 3. Run it with …`. Empty for text before the first H2. */
    readonly heading: string;
    /** `<externalId>#<github-slug>` — what search returns and a reader can open. */
    readonly anchor: string;
    readonly body: string;
    /**
     * sha256 of the title, heading path and body — everything a model template can see — so a
     * chunk is re-embedded exactly when its embedded text would change, for any model.
     */
    readonly hash: string;
}

export interface MarkdownChunkOptions {
    readonly externalId: string;
    /** Document title; part of the hash, and what a model template's `{title}` receives. */
    readonly title: string | null;
    readonly mode: ChunkingMode;
    readonly maxChars: number;
    readonly overlapChars: number;
}

/** One source line, with what the parse tree says about it. */
interface SourceLine {
    readonly text: string;
    /** Inside a code or HTML block: a blank line here is content, never a split point. */
    readonly block: boolean;
    /** The first line (header row) of a table. */
    readonly tableStart: boolean;
}

/** A blank-line separated block of a section, the unit a long section is split into. */
interface Paragraph {
    readonly text: string;
    readonly table: boolean;
}

interface Section {
    readonly path: readonly string[];
    readonly slug: string | null;
    readonly lines: SourceLine[];
}

/** A top-level heading with text: a candidate chunk boundary, or the title. */
interface HeadingLine {
    readonly depth: number;
    readonly text: string;
    /** Index of its last source line: a setext heading has its underline below the text. */
    readonly endLine: number;
}

export const HEADING_SEPARATOR = ' › ';

/** Line endings as markdown counts them, so a line index here is mdast's `line - 1`. */
const LINE_ENDING = /\r\n|\r|\n/;
const BLANK_LINE = /^[ \t]*$/;

/**
 * Cuts markdown into chunks for embedding and full-text search. Structure comes from the mdast
 * parse tree (`MarkdownParserService`), text from the source lines, so a chunk body is the
 * markdown exactly as written.
 *
 * - **H1 is the title**, not a chunk boundary: the first H1 is dropped from the body and becomes
 *   the document title. Text before the first H2 is a chunk with an empty heading.
 * - **Headings are what a markdown renderer sees**: ATX and setext, at the top level only — never
 *   inside a code fence, an HTML block, a list or a quote.
 * - **H2 and H3 start a chunk** (`SECTIONS`); H4–H6 stay inside their section. An H2 directly
 *   followed by an H3 produces no empty chunk — the H2 lives on in the H3's heading path.
 * - **A long section is split at paragraph boundaries** (blank lines outside code and HTML
 *   blocks), every part keeping the section's heading and anchor. A paragraph longer than the
 *   limit is split at line boundaries, and a line longer than that at the limit itself.
 * - **`ENTRIES`** cuts at H2 only and never splits: one chunk per entry of a log.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class MarkdownChunkerService {
    /**
     * Stored with each document's chunks. Bump it when a change here alters what any document
     * yields: the next scheduled run lists every document again and re-chunks it. Chunks whose
     * text did not change keep their hash, and so their embeddings.
     */
    public static readonly VERSION = 1;

    public constructor(private readonly parser: MarkdownParserService) {}

    /**
     * A chunk as it reads on its own: heading path, a blank line, the body. What a model
     * template's `{text}` receives; the title is passed separately as `{title}`.
     */
    public static documentText(heading: string, body: string): string {
        return StringUtils.isNotEmpty(heading) ? `${heading}\n\n${body}` : body;
    }

    /** The hash of a chunk: title, heading path and body, independent of any model's template. */
    public static hash(title: string | null, heading: string, body: string): string {
        return createHash('sha256')
            .update(`${title ?? ''}\u0000${MarkdownChunkerService.documentText(heading, body)}`)
            .digest('hex');
    }

    /** The text of the first top-level H1, or `null`. */
    public extractTitle(markdown: string): string | null {
        const tree = this.parser.parse(markdown);

        for (const node of tree.children) {
            if (node.type === 'heading' && node.depth === 1) {
                const text = this.headingText(node, markdown);

                if (StringUtils.isNotEmpty(text)) {
                    return text;
                }
            }
        }

        return null;
    }

    public chunk(markdown: string, options: MarkdownChunkOptions): MarkdownChunk[] {
        const chunks: MarkdownChunk[] = [];

        for (const section of this.sections(markdown, options.mode)) {
            const lines = MarkdownChunkerService.trimLines(section.lines);
            const body = lines.map((line) => line.text).join('\n');

            if (!StringUtils.isNotEmpty(body)) {
                continue;
            }

            const heading = section.path.join(HEADING_SEPARATOR);
            const anchor = CommonUtils.isNull(section.slug) ? options.externalId : `${options.externalId}#${section.slug}`;
            const parts = options.mode === ChunkingMode.Entries || body.length <= options.maxChars
                ? [body]
                : this.split(this.paragraphs(lines), options.maxChars, options.overlapChars);

            for (const part of parts) {
                chunks.push({
                    ord: chunks.length,
                    heading,
                    anchor,
                    body: part,
                    hash: MarkdownChunkerService.hash(options.title, heading, part)
                });
            }
        }

        return chunks;
    }

    private sections(markdown: string, mode: ChunkingMode): Section[] {
        const tree = this.parser.parse(markdown);
        const lines = this.sourceLines(markdown, tree);
        const headings = this.headingLines(markdown, tree);
        const slugger = new GithubSlugger();
        let current: Section = { path: [], slug: null, lines: [] };
        const sections: Section[] = [current];
        let h2: string | null = null;
        let titleSeen = false;

        for (let index = 0; index < lines.length; index++) {
            const heading = headings.get(index);

            if (CommonUtils.isUndefined(heading)) {
                current.lines.push(lines[index]);
                continue;
            }

            const start = index;

            index = heading.endLine;
            // Every heading takes a slug, title included, so de-duplication counts like GitHub's.
            const slug = slugger.slug(heading.text);

            if (heading.depth === 1 && !titleSeen && sections.length === 1) {
                titleSeen = true;
                continue;
            }

            if (heading.depth <= 2) {
                h2 = heading.text;
                current = { path: [heading.text], slug, lines: [] };
                sections.push(current);
            } else if (heading.depth === 3 && mode === ChunkingMode.Sections) {
                current = { path: CommonUtils.isNull(h2) ? [heading.text] : [h2, heading.text], slug, lines: [] };
                sections.push(current);
            } else {
                current.lines.push(...lines.slice(start, index + 1));
            }
        }

        return sections;
    }

    /** The source lines, each marked with the blocks the parse tree puts it in. */
    private sourceLines(markdown: string, tree: Root): SourceLine[] {
        const texts = markdown.split(LINE_ENDING);
        const block = new Set<number>();
        const tableStarts = new Set<number>();
        const visit = (node: Nodes): void => {
            if (CommonUtils.notUndefined(node.position)) {
                const start = node.position.start.line - 1;

                if (node.type === 'code' || node.type === 'html') {
                    for (let line = start; line < node.position.end.line; line++) {
                        block.add(line);
                    }
                } else if (node.type === 'table') {
                    tableStarts.add(start);
                }
            }

            if ('children' in node) {
                node.children.forEach(visit);
            }
        };

        visit(tree);

        return texts.map((text, index) => ({ text, block: block.has(index), tableStart: tableStarts.has(index) }));
    }

    /** The top-level headings with text, by the index of their first source line. */
    private headingLines(markdown: string, tree: Root): Map<number, HeadingLine> {
        const headings = new Map<number, HeadingLine>();

        for (const node of tree.children) {
            if (node.type !== 'heading' || CommonUtils.isUndefined(node.position)) {
                continue;
            }

            const text = this.headingText(node, markdown);

            // An empty `##` is no boundary: its line stays in the body, as it renders.
            if (StringUtils.isNotEmpty(text)) {
                headings.set(node.position.start.line - 1, { depth: node.depth, text, endLine: node.position.end.line - 1 });
            }
        }

        return headings;
    }

    /**
     * Heading text as rendered: the source between the heading markers, with link and image
     * syntax reduced to its text. Emphasis and code spans are kept as written.
     */
    private headingText(heading: Heading, markdown: string): string {
        const first = heading.children.at(0)?.position;
        const last = heading.children.at(-1)?.position;

        if (CommonUtils.isUndefined(first) || CommonUtils.isUndefined(last)) {
            return '';
        }

        return this.reduceLinks(heading.children, markdown, first.start.offset!, last.end.offset!)
            .replace(/[ \t]*(?:\r\n|\r|\n)[ \t]*/g, ' ')
            .trim();
    }

    /** `markdown[start, end)` with every link, link reference and image replaced by its text. */
    private reduceLinks(nodes: readonly Nodes[], markdown: string, start: number, end: number): string {
        let text = '';
        let cursor = start;

        for (const node of nodes) {
            const position = node.position;

            if (CommonUtils.isUndefined(position)) {
                continue;
            }

            const from = position.start.offset!;
            const to = position.end.offset!;

            if (node.type === 'link' || node.type === 'linkReference') {
                const first = node.children.at(0)?.position;
                const last = node.children.at(-1)?.position;
                const inner = CommonUtils.isUndefined(first) || CommonUtils.isUndefined(last)
                    ? ''
                    : this.reduceLinks(node.children, markdown, first.start.offset!, last.end.offset!);

                text += markdown.slice(cursor, from) + inner;
                cursor = to;
            } else if (node.type === 'image' || node.type === 'imageReference') {
                text += markdown.slice(cursor, from) + (node.alt ?? '');
                cursor = to;
            } else if ('children' in node) {
                text += markdown.slice(cursor, from) + this.reduceLinks(node.children, markdown, from, to);
                cursor = to;
            }
        }

        return text + markdown.slice(cursor, end);
    }

    /** Blank-line separated blocks; a blank line inside a code or HTML block does not separate. */
    private paragraphs(lines: readonly SourceLine[]): Paragraph[] {
        const paragraphs: Paragraph[] = [];
        let buffer: SourceLine[] = [];
        const flush = (): void => {
            if (!CommonUtils.isEmpty(buffer)) {
                paragraphs.push({ text: buffer.map((line) => line.text).join('\n'), table: buffer[0].tableStart });
                buffer = [];
            }
        };

        for (const line of lines) {
            if (!line.block && !StringUtils.isNotEmpty(line.text)) {
                flush();
                continue;
            }

            buffer.push(line);
        }

        flush();

        return paragraphs;
    }

    private split(blocks: readonly Paragraph[], maxChars: number, overlapChars: number): string[] {
        const paragraphs = blocks
            .flatMap((paragraph) => paragraph.text.length > maxChars ? this.hardSplit(paragraph, maxChars) : [paragraph.text]);
        const parts: string[] = [];
        let current: string[] = [];

        for (const paragraph of paragraphs) {
            if (!CommonUtils.isEmpty(current) && MarkdownChunkerService.joinedLength([...current, paragraph]) > maxChars) {
                parts.push(current.join('\n\n'));

                const overlap = MarkdownChunkerService.tail(current, overlapChars);

                current = MarkdownChunkerService.joinedLength([...overlap, paragraph]) > maxChars ? [] : overlap;
            }

            current.push(paragraph);
        }

        if (!CommonUtils.isEmpty(current)) {
            parts.push(current.join('\n\n'));
        }

        return parts;
    }

    /**
     * Splits one oversized paragraph at line boundaries. A markdown table repeats its header and
     * separator rows on every piece, so each piece still says what its columns are — without it
     * a piece of the architecture stack table is a list of cells with no meaning.
     */
    private hardSplit(paragraph: Paragraph, maxChars: number): string[] {
        const lines = paragraph.text.split('\n');
        const header = paragraph.table && lines.length >= 2 && lines[0].length + lines[1].length + 2 < maxChars / 2 ? lines.slice(0, 2) : [];
        const headerText = header.join('\n');
        const pieces: string[] = [];
        let buffer = headerText;
        let hasRows = false;

        for (const line of lines.slice(header.length)) {
            for (let start = 0; start < Math.max(line.length, 1); start += maxChars) {
                const piece = line.slice(start, start + maxChars);

                if (hasRows && buffer.length + 1 + piece.length > maxChars) {
                    pieces.push(buffer);
                    buffer = headerText;
                    hasRows = false;
                }

                buffer = CommonUtils.isEmpty(buffer) ? piece : `${buffer}\n${piece}`;
                hasRows = true;
            }
        }

        if (hasRows) {
            pieces.push(buffer);
        }

        return pieces;
    }

    /** Without leading whitespace-only lines and trailing blank lines; the last line right-trimmed. */
    private static trimLines(lines: readonly SourceLine[]): SourceLine[] {
        let start = 0;
        let end = lines.length;

        while (start < end && BLANK_LINE.test(lines[start].text)) {
            start++;
        }

        while (end > start && !StringUtils.isNotEmpty(lines[end - 1].text.trim())) {
            end--;
        }

        const trimmed = lines.slice(start, end);

        if (!CommonUtils.isEmpty(trimmed)) {
            const last = trimmed[trimmed.length - 1];

            trimmed[trimmed.length - 1] = { ...last, text: last.text.trimEnd() };
        }

        return trimmed;
    }

    private static joinedLength(paragraphs: readonly string[]): number {
        return paragraphs.reduce((sum, paragraph) => sum + paragraph.length, 0) + Math.max(0, paragraphs.length - 1) * 2;
    }

    /** The trailing paragraphs of `paragraphs` that fit in `budget` characters. */
    private static tail(paragraphs: readonly string[], budget: number): string[] {
        const kept: string[] = [];

        for (let i = paragraphs.length - 1; i >= 0; i--) {
            if (MarkdownChunkerService.joinedLength([paragraphs[i], ...kept]) > budget) {
                break;
            }
            kept.unshift(paragraphs[i]);
        }

        return kept;
    }
}
