import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { ON_BEHALF_OF_HEADER, ON_BEHALF_OF_PATTERN } from '../models/OnBehalfOf.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import { FrontmatterService } from './FrontmatterService.js';
import { MarkdownChunkerService } from './MarkdownChunkerService.js';
import { SecretScanService } from './SecretScanService.js';

/** A line of `---` opening a YAML header. */
const FRONTMATTER_OPENING = /^﻿?---[ \t]*\r?\n/;

/**
 * What may be written where, and in which shape. Every refusal is a `400` that says what to
 * change. Secrets are refused, not flagged.
 *
 * An `EDITOR` may create, rewrite and delete any `.md` path under the content root of the KB's
 * source, at any depth; nothing under the mirror root, under `skillsPath` or outside the content
 * root. Where an id lies is the source's to say (`locate`). The only checks on the content are generic: a
 * frontmatter, when there is one, is closed and parses as a YAML 1.2 mapping without duplicate keys.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentValidationService {
    public constructor(
        private readonly frontmatter: FrontmatterService,
        private readonly chunker: MarkdownChunkerService,
        private readonly secrets: SecretScanService,
        private readonly sources: SourceAdapterFactory
    ) {}

    /**
     * The username a write is for, from the `On-Behalf-Of` header. Checked here, not by the
     * header's schema: Ts.ED does not validate header parameters.
     */
    public onBehalfOf(value: string | undefined): string {
        if (!StringUtils.isNotEmpty(value) || !ON_BEHALF_OF_PATTERN.test(value)) {
            throw new BadRequest(`${ON_BEHALF_OF_HEADER} must name the user the write is for: a username of letters, digits and _ . @ + -.`);
        }

        return value;
    }

    /**
     * A whole document for `PUT /documents`. Returns the commit subject: its frontmatter `title`,
     * else its first H1, else its path.
     */
    public document(kb: KnowledgeBaseConfig, settings: KnowledgeBaseSettings, id: string, content: string): string {
        this.contentPath(kb, settings, id);

        const { data, body, error } = this.frontmatter.parse(content);

        if (FRONTMATTER_OPENING.test(content) && body === content) {
            throw new BadRequest(`${id} opens a frontmatter with --- but never closes it with a --- line.`);
        }

        if (CommonUtils.notUndefined(error)) {
            throw new BadRequest(`${id} has a frontmatter that is not a YAML mapping without duplicate keys: ${error}`);
        }

        this.refuseSecrets(content, id);

        // Typed loosely so the guard can narrow it; a non-string title fails the guard.
        const title = data.title as string | undefined;

        return StringUtils.isNotEmpty(title) ? title.trim() : this.chunker.extractTitle(body) ?? id;
    }

    /** What `DELETE /documents` may delete: any `.md` path under the content root. */
    public deletable(kb: KnowledgeBaseConfig, settings: KnowledgeBaseSettings, id: string): void {
        this.contentPath(kb, settings, id);
    }

    /** A `.md` path under the content root, at any depth: no empty, `.` or `..` segment, nothing under the mirror root or `skillsPath`. */
    public contentPath(kb: KnowledgeBaseConfig, settings: KnowledgeBaseSettings, id: string): void {
        if (id.split('/').some((segment) => !StringUtils.isNotEmpty(segment) || segment === '.' || segment === '..')) {
            throw new BadRequest('A path is relative to the repository: no leading /, no empty segment, no . or .. segment.');
        }

        if (!id.endsWith('.md')) {
            throw new BadRequest('Only a markdown document can be written: the path must end in .md.');
        }

        if (CommonUtils.notUndefined(settings.skillsPath) && id.startsWith(settings.skillsPath)) {
            throw new BadRequest(`${settings.skillsPath} holds this knowledge base's skills, which are never written through the API: change them in the repository.`);
        }

        const source = this.sources.get(kb);
        const location = source.locate?.(id, settings) ?? null;

        if (location?.root === SourceRoot.Mirror) {
            throw new BadRequest(`${source.roots?.(settings)[SourceRoot.Mirror]} is generated from other repositories' docs and never written here: change the doc in its repository.`);
        }

        if (location?.root !== SourceRoot.Content) {
            throw new BadRequest(`A document of this knowledge base lives under its content root: the path must start with ${source.roots?.(settings)[SourceRoot.Content]}.`);
        }
    }

    /** Refuses text that looks like it holds a secret, saying what and where — never the value. */
    public refuseSecrets(text: string, what: string): void {
        const finding = this.secrets.scan(text);

        if (CommonUtils.notNull(finding)) {
            throw new BadRequest(
                `Refused: ${what} looks like it holds ${finding.kind} (line ${finding.line}). The knowledge base is written as if it were public — remove it.`
            );
        }
    }
}
