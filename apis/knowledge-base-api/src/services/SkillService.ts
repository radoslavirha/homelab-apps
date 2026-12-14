import { createHash } from 'node:crypto';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { NotImplemented } from '@tsed/exceptions';
import { z } from 'zod';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { SkillFrontmatterSchema } from '../rules/SkillFrontmatterSchema.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { SourceFolderReader } from '../sources/SourceFolderReader.js';
import type { SourceTreeFile } from '../sources/SourceTreeFile.js';
import { FrontmatterService } from './FrontmatterService.js';
import type { RevisionSettings } from './KnowledgeBaseSettingsService.js';

/** The file that makes a folder a skill. */
const SKILL_FILE = 'SKILL.md';
/** The most one skill may hold, as the MCP Skills extension sets it. */
const MAX_FILES = 512;
const MAX_BYTES = 16 * 1024 * 1024;

/** One file of a skill. */
export interface SkillFile {
    /** Inside the skills folder: the skill's path, `/`, the file's path in the skill. */
    readonly path: string;
    readonly size: number;
    /** `sha256:` and the hex digest of the file's bytes. */
    readonly digest: string;
    /** The file as the source lists it, which reading it takes. */
    readonly source: SourceTreeFile;
}

export interface Skill {
    /** The skill's folder inside the skills folder; its last segment is the name. */
    readonly path: string;
    readonly name: string;
    readonly description: string;
    /** The header of `SKILL.md`, every field as written. */
    readonly frontmatter: Record<string, unknown>;
    /** Every file under the folder, `SKILL.md` and the files of nested skills included. */
    readonly files: readonly SkillFile[];
}

export interface SkillFileContent extends SkillFile {
    readonly bytes: Buffer;
}

/** The skills of one knowledge base at one revision, read or being read. */
interface CachedSkills {
    readonly revision: string;
    readonly skills: Promise<Skill[]>;
}

/**
 * Reads the skills a knowledge base holds in its `skillsPath` folder, at a given revision: a skill
 * is a folder with a `SKILL.md`, as the Agent Skills specification defines it. A folder that does
 * not fit is left out and logged; it never fails the others.
 *
 * A revision never changes, so its skills are read once and the last one's are kept per knowledge
 * base. A failed read of the source is not kept.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class SkillService {
    private readonly cache = new Map<string, CachedSkills>();
    private readonly log: BaseLogger;

    public constructor(
        private readonly sources: SourceAdapterFactory,
        private readonly frontmatter: FrontmatterService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KB_SKILLS');
    }

    /** The skills, by path; none when the knowledge base names no `skillsPath`. */
    public list(kb: KnowledgeBaseConfig, at: RevisionSettings): Promise<Skill[]> {
        const folder = at.settings.skillsPath;

        if (CommonUtils.isUndefined(folder)) {
            return Promise.resolve([]);
        }

        const cached = this.cache.get(kb.id);

        if (CommonUtils.notUndefined(cached) && cached.revision === at.revision) {
            return cached.skills;
        }

        const skills = this.load(kb, this.folders(kb), folder, at.revision).catch((error: unknown) => {
            if (this.cache.get(kb.id)?.revision === at.revision) {
                this.cache.delete(kb.id);
            }

            throw error;
        });

        this.cache.set(kb.id, { revision: at.revision, skills });

        return skills;
    }

    /** A file of one of the skills, with its bytes; `null` for any other path. */
    public async read(kb: KnowledgeBaseConfig, at: RevisionSettings, path: string): Promise<SkillFileContent | null> {
        const skills = await this.list(kb, at);
        const file = skills.flatMap((skill) => skill.files).find((candidate) => candidate.path === path);

        if (CommonUtils.isUndefined(file)) {
            return null;
        }

        return { ...file, bytes: await this.folders(kb).read(file.source) };
    }

    private folders(kb: KnowledgeBaseConfig): SourceFolderReader {
        const folders = this.sources.get(kb).folders;

        if (CommonUtils.isUndefined(folders)) {
            throw new NotImplemented(`Knowledge base ${kb.id} has a ${kb.source} source, which cannot read its skills.`);
        }

        return folders;
    }

    private async load(kb: KnowledgeBaseConfig, folders: SourceFolderReader, folder: string, revision: string): Promise<Skill[]> {
        const files = (await folders.list(folder, revision))
            .map((source) => ({ path: source.path.slice(folder.length), source }))
            .sort((left, right) => left.path.localeCompare(right.path, 'en'));
        const skills: Skill[] = [];

        // One skill and one file at a time: every file is a request to the source.
        for (const manifest of files.filter((file) => file.path === SKILL_FILE || file.path.endsWith(`/${SKILL_FILE}`))) {
            const root = manifest.path.slice(0, -SKILL_FILE.length);
            const skill = await this.skill(folders, root, files.filter((file) => file.path.startsWith(root)));

            if ('reason' in skill) {
                this.log.warn('Skill left out.', {
                    event: 'KB_SKILL_SKIPPED',
                    knowledgeBase: kb.id,
                    revision,
                    skill: manifest.path,
                    reason: skill.reason
                });
            } else {
                skills.push(skill);
            }
        }

        return skills;
    }

    /** The skill in the folder `root` (ending in `/`, or empty), or why it is not one. */
    private async skill(
        folders: SourceFolderReader,
        root: string,
        files: readonly { path: string; source: SourceTreeFile }[]
    ): Promise<Skill | { reason: string }> {
        if (files.length > MAX_FILES) {
            return { reason: `It holds more than ${MAX_FILES} files.` };
        }

        const manifest = await folders.read(files.find((file) => file.path === `${root}${SKILL_FILE}`)!.source);
        const header = this.frontmatter.parse(manifest.toString('utf-8'));

        if (CommonUtils.notUndefined(header.error)) {
            return { reason: header.error };
        }

        const parsed = SkillFrontmatterSchema.safeParse(header.data);

        if (!parsed.success) {
            return { reason: z.prettifyError(parsed.error).replaceAll('\n', ' ') };
        }

        const path = root.slice(0, -1);

        if (path.split('/').at(-1) !== parsed.data.name) {
            return { reason: `name is ${parsed.data.name}, which is not the name of its folder.` };
        }

        const described: SkillFile[] = [];
        let total = 0;

        for (const file of files) {
            const bytes = file.path === `${root}${SKILL_FILE}` ? manifest : await folders.read(file.source);

            total += bytes.length;

            if (total > MAX_BYTES) {
                return { reason: `Its files are larger than ${MAX_BYTES} bytes.` };
            }

            described.push({
                path: file.path,
                size: bytes.length,
                digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}`,
                source: file.source
            });
        }

        return { path, name: parsed.data.name, description: parsed.data.description, frontmatter: header.data, files: described };
    }
}
