import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { ContentType } from '../models/config/ContentType.enum.js';
import type { GitRootsConfig } from '../models/config/GitRoots.js';
import { FrontmatterService } from './FrontmatterService.js';
import { type LinkEdge, LinkExtractorService } from './LinkExtractorService.js';
import { type MarkdownChunk, MarkdownChunkerService } from './MarkdownChunkerService.js';
import { type SecretFinding, SecretScanService } from './SecretScanService.js';

/** One document to parse. Crosses a process boundary as JSON: plain values only. */
export interface DocumentParserInput {
    /** The document's read id: its path in the repository. */
    readonly externalId: string;
    /** The whole document, frontmatter included. */
    readonly content: string;
    readonly contentType: ContentType;
    /** The title the source gives. Without one, the first H1 is the title. */
    readonly title: string | null;
    /** The title of a document that has neither. */
    readonly name: string | null;
    readonly roots: GitRootsConfig;
    readonly maxChars: number;
    readonly overlapChars: number;
    /** Whether the document's links are wanted; `false` yields none. */
    readonly withLinks: boolean;
    /** The frontmatter keys that name the documents this one depends on. */
    readonly impactKeys: readonly string[];
}

export interface ParsedDocument {
    readonly title: string | null;
    readonly chunks: readonly MarkdownChunk[];
    readonly links: readonly LinkEdge[];
}

/** What a document to be written holds: a secret, or, when it holds none, its title. */
export interface DocumentCheck {
    readonly secret: SecretFinding | null;
    readonly title: string | null;
}

/**
 * Everything that reads the text of a document. How long that takes and how much memory it needs
 * depends on the text, so it runs in a process of its own (`parserProcess.ts`): call it through
 * `ParserProcessService`, never in the server's process.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentParserService {
    public constructor(
        private readonly frontmatter: FrontmatterService,
        private readonly chunker: MarkdownChunkerService,
        private readonly links: LinkExtractorService,
        private readonly secrets: SecretScanService
    ) {}

    /** The document's title, chunks and links, found the way its KB's content type says. */
    public parse(input: DocumentParserInput): ParsedDocument {
        switch (input.contentType) {
            case ContentType.Markdown: {
                const { externalId, roots, maxChars, overlapChars, impactKeys } = input;
                const { data, body } = this.frontmatter.parse(input.content);
                const title = input.title ?? this.chunker.extractTitle(body) ?? input.name;

                return {
                    title,
                    chunks: this.chunker.chunk(body, { externalId, title, maxChars, overlapChars }),
                    links: input.withLinks ? this.links.extract({ id: externalId, body, frontmatter: data, roots, impactKeys }) : []
                };
            }
        }
    }

    /**
     * Looks for a secret, then does all an index run will do with the document: one that passes
     * here can be indexed.
     */
    public async check(input: DocumentParserInput): Promise<DocumentCheck> {
        const secret = await this.scan(input.content);

        return CommonUtils.notNull(secret) ? { secret, title: null } : { secret, title: this.parse(input).title };
    }

    /** The first secret in a text that is not a document, such as a commit message. */
    public scan(text: string): Promise<SecretFinding | null> {
        return this.secrets.scan(text);
    }
}
