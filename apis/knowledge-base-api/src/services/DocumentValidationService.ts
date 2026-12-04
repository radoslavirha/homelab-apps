import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import { GitRoot } from '../models/config/GitRoot.enum.js';
import { GitRoots, type GitRootsConfig } from '../models/config/GitRoots.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { ON_BEHALF_OF_HEADER, ON_BEHALF_OF_PATTERN } from '../models/OnBehalfOf.js';
import { FrontmatterService } from './FrontmatterService.js';
import { MarkdownChunkerService } from './MarkdownChunkerService.js';
import { SecretScanService } from './SecretScanService.js';

/** `raw/YYYY-MM-DD-<kebab-slug>.md`; group 1 is the date. */
const RAW_ID = /^raw\/(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;

/** A line of `---` opening a YAML header. */
const FRONTMATTER_OPENING = /^﻿?---[ \t]*\r?\n/;

/**
 * What may be written where, and in which shape. Every refusal is a `400` that says what to
 * change. Secrets are refused, not flagged.
 *
 * Only a KB with `git.contentRoot` is writable. There an `EDITOR` may create, rewrite and delete
 * any `.md` path under the content root, at any depth; nothing under the mirror root or outside
 * the content root. The only checks on the content are generic: a frontmatter, when there is one,
 * is closed and parses as a YAML 1.2 mapping without duplicate keys. A KB without a content root
 * is read-only.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentValidationService {
    public constructor(
        private readonly frontmatter: FrontmatterService,
        private readonly chunker: MarkdownChunkerService,
        private readonly secrets: SecretScanService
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

    /** The KB's roots, when it has a content root; a KB without one is read-only. */
    public writable(kb: KnowledgeBaseConfig): GitRootsConfig {
        if (CommonUtils.isUndefined(kb.git.contentRoot)) {
            throw new BadRequest(`Knowledge base ${kb.id} has no content root (git.contentRoot), so it is read-only.`);
        }

        return kb.git;
    }

    /**
     * `POST /notes` writes `raw/` notes, a folder only KBs without a content root had, and those
     * are read-only now. Always throws: a note is a document like any other, written with
     * `PUT /documents`. The route goes when the old KBs are migrated.
     */
    public refuseNote(kb: KnowledgeBaseConfig): never {
        const git = this.writable(kb);

        throw new BadRequest(`POST /notes no longer writes notes: create the note with PUT /documents under ${git.contentRoot}.`);
    }

    /**
     * A whole document for `PUT /documents`. Returns the commit subject: its frontmatter `title`,
     * else its first H1, else its path.
     */
    public document(kb: KnowledgeBaseConfig, id: string, content: string): string {
        this.contentPath(this.writable(kb), id);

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
    public deletable(kb: KnowledgeBaseConfig, id: string): void {
        this.contentPath(this.writable(kb), id);
    }

    /** A `.md` path under the content root, at any depth: no empty, `.` or `..` segment, nothing under the mirror root. */
    public contentPath(git: GitRootsConfig, id: string): void {
        if (id.split('/').some((segment) => !StringUtils.isNotEmpty(segment) || segment === '.' || segment === '..')) {
            throw new BadRequest('A path is relative to the repository: no leading /, no empty segment, no . or .. segment.');
        }

        if (!id.endsWith('.md')) {
            throw new BadRequest('Only a markdown document can be written: the path must end in .md.');
        }

        const location = GitRoots.locate(git, id);

        if (location?.root === GitRoot.Mirror) {
            throw new BadRequest(`${git.mirrorRoot} is generated from other repositories' docs and never written here: change the doc in its repository.`);
        }

        if (CommonUtils.isNull(location)) {
            throw new BadRequest(`A document of this knowledge base lives under its content root: the path must start with ${git.contentRoot}.`);
        }
    }

    /** A `raw/` note's id, with a real date — what `supersedes` must name. */
    public isNoteId(id: string): boolean {
        const match = RAW_ID.exec(id);

        return CommonUtils.notNull(match) && this.isCalendarDate(match[1]);
    }

    /** `YYYY-MM-DD` that is a real calendar date — `2026-02-30` is not. */
    public isCalendarDate(value: unknown): value is string {
        if (!StringUtils.isString(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return false;
        }

        const parsed = new Date(`${value}T00:00:00Z`);

        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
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
