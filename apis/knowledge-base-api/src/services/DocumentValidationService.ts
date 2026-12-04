import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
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

/** `work/YYYY-MM-DD-<kebab-slug>/spec.md` or `plan.md`; group 1 is the date. */
const WORK_ID = /^work\/(\d{4}-\d{2}-\d{2})-[a-z0-9]+(?:-[a-z0-9]+)*\/(?:spec|plan)\.md$/;

const WORK_STATUSES: readonly string[] = ['draft', 'approved', 'in-progress', 'done', 'abandoned', 'reference'];

const MIRROR_REFUSED = 'mirror/ is generated from the repositories\' docs and never written here: change the doc in its repository.';

const RAW_REWRITE_REFUSED = 'raw/ notes are append-only: to change what one says, create a new note (POST /notes) with supersedes pointing at it.';

/** A line of `---` opening a YAML header. */
const FRONTMATTER_OPENING = /^﻿?---[ \t]*\r?\n/;

/**
 * What may be written where, and in which shape. Every refusal is a `400` that says what to
 * change. Secrets are refused, not flagged.
 *
 * **A KB with `git.contentRoot`**: any `.md` path under the content root, at any depth, may be
 * created, rewritten and deleted; nothing under the mirror root or outside the content root. The
 * only checks on the content are generic: a frontmatter, when there is one, parses as a YAML 1.2
 * mapping without duplicate keys.
 *
 * **A KB without** keeps the rules of the development KB's own note checker:
 *
 * | Area | Create | Rewrite | Delete |
 * |---|---|---|---|
 * | `raw/` | as fields, `POST /notes` | never — append-only | yes |
 * | `work/` | yes | yes | yes |
 * | `mirror/`, anything else | never | never | never |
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

    /**
     * A whole document for `PUT /documents`, by the rules of its KB. Returns the commit subject:
     * its title, else its path.
     */
    public document(kb: KnowledgeBaseConfig, id: string, content: string): string {
        if (CommonUtils.isUndefined(kb.git.contentRoot)) {
            return this.workDocument(id, content);
        }

        this.contentPath(kb.git, id);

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

    /** What `DELETE /documents` may delete, by the rules of its KB. */
    public deletable(kb: KnowledgeBaseConfig, id: string): void {
        if (CommonUtils.isUndefined(kb.git.contentRoot)) {
            this.deletablePath(id);
        } else {
            this.contentPath(kb.git, id);
        }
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

    /** A whole `work/` document, valid as a spec or a plan. Returns its title (the first H1). */
    public workDocument(id: string, content: string): string {
        this.writablePath(id);

        const problems: string[] = [];
        const { data, body, error } = this.frontmatter.parse(content);

        if (!/^﻿?---[ \t]*\r?\n/.test(content)) {
            problems.push('it must start with --- frontmatter (status, repos, created)');
        } else if (CommonUtils.notUndefined(error)) {
            problems.push(`its frontmatter does not parse: ${error}`);
        } else {
            if (!StringUtils.isString(data.status) || !WORK_STATUSES.includes(data.status)) {
                problems.push(`status: must be one of ${WORK_STATUSES.join(', ')}`);
            }

            if (!ArrayUtils.isArray(data.repos) || !data.repos.every((repo) => StringUtils.isNotEmpty(repo))) {
                problems.push('repos: must be a list of repository names, e.g. [homelab, homelab-apps], or []');
            }

            if (!this.isCalendarDate(data.created)) {
                problems.push('created: must be a YYYY-MM-DD date');
            }
        }

        const title = this.chunker.extractTitle(body);

        if (CommonUtils.isNull(title)) {
            problems.push('it needs a "# " title line');
        }

        if (!CommonUtils.isEmpty(problems)) {
            throw new BadRequest(`${id} is not a valid spec or plan: ${problems.join('; ')}.`);
        }

        this.refuseSecrets(content, id);

        return title!;
    }

    /** Where `PUT /documents` may write: `work/` specs and plans, nothing else. */
    public writablePath(id: string): void {
        if (id.startsWith('mirror/')) {
            throw new BadRequest(MIRROR_REFUSED);
        }

        if (id.startsWith('raw/')) {
            throw new BadRequest(RAW_REWRITE_REFUSED);
        }

        const match = WORK_ID.exec(id);

        if (CommonUtils.isNull(match) || !this.isCalendarDate(match[1])) {
            throw new BadRequest('A spec or plan id must be work/YYYY-MM-DD-<kebab-slug>/spec.md or plan.md, with a real date.');
        }
    }

    /** What `DELETE /documents` may delete: a `raw/` note or a `work/` document. */
    public deletablePath(id: string): void {
        if (id.startsWith('mirror/')) {
            throw new BadRequest(MIRROR_REFUSED);
        }

        if (!this.isNoteId(id) && !WORK_ID.test(id)) {
            throw new BadRequest('Only a raw/ note (raw/YYYY-MM-DD-<slug>.md) or a work/ spec or plan can be deleted.');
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
