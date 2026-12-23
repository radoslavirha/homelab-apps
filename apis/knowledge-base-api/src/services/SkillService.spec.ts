import { createHash } from 'node:crypto';
import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { NotImplemented } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { SourceFolderReader } from '../sources/SourceFolderReader.js';
import { FakeSourceAdapter } from '../test/FakeSourceAdapter.js';
import { TestFakes } from '../test/TestFakes.js';
import { ConfigService } from './ConfigService.js';
import type { RevisionSettings } from './KnowledgeBaseSettingsService.js';
import { SkillService } from './SkillService.js';

const FOLDER = 'content/.agents/skills/';

const manifest = (name: string, extra = ''): string => `---\nname: ${name}\ndescription: When to use ${name}.\n${extra}---\n\n# ${name}\n`;

const digest = (content: string): string => `sha256:${createHash('sha256').update(content).digest('hex')}`;

describe('SkillService', () => {
    let service: SkillService;
    let source: FakeSourceAdapter;
    let kb: KnowledgeBaseConfig;

    const at = (revision = 'c1', skillsPath: string | undefined = FOLDER): RevisionSettings => ({
        revision,
        settings: TestFakes.settings(kb, { skillsPath })
    });

    /** `path` is inside the skills folder. */
    const seed = (path: string, content: string, revision = 'c1'): void => source.seed(revision, `${FOLDER}${path}`, content);

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<SkillService>(SkillService);
        source = new FakeSourceAdapter();
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
        vi.spyOn(PlatformTest.get<SourceAdapterFactory>(SourceAdapterFactory), 'get').mockReturnValue(source);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists none, without reading the source, when the knowledge base names no skillsPath', async () => {
        expect.assertions(2);

        const list = vi.spyOn(source.folders, 'list');

        expect(await service.list(kb, { revision: 'c1', settings: TestFakes.settings(kb, { skillsPath: undefined }) })).toEqual([]);
        expect(list).not.toHaveBeenCalled();
    });

    it('lists a skill with its header as written and every file under its folder', async () => {
        expect.assertions(1);

        const skill = manifest('writing-specs', 'metadata:\n  version: "2"\n');

        seed('writing-specs/SKILL.md', skill);
        seed('writing-specs/reference/layout.md', '# Layout\n');
        seed('README.md', '# Not part of a skill\n');
        source.seed('c1', 'content/notes.md', '# Outside the folder\n');

        expect(await service.list(kb, at())).toEqual([{
            path: 'writing-specs',
            name: 'writing-specs',
            description: 'When to use writing-specs.',
            frontmatter: { name: 'writing-specs', description: 'When to use writing-specs.', metadata: { version: '2' } },
            files: [
                expect.objectContaining({ path: 'writing-specs/reference/layout.md', size: 9, digest: digest('# Layout\n') }),
                expect.objectContaining({ path: 'writing-specs/SKILL.md', size: skill.length, digest: digest(skill) })
            ]
        }]);
    });

    it('lists a nested skill on its own, and its files as part of the one around it', async () => {
        expect.assertions(2);

        seed('kb/SKILL.md', manifest('kb'));
        seed('kb/specs/SKILL.md', manifest('specs'));

        const skills = await service.list(kb, at());

        expect(skills.map((skill) => skill.path)).toEqual(['kb', 'kb/specs']);
        expect(skills[0].files.map((file) => file.path)).toEqual(['kb/SKILL.md', 'kb/specs/SKILL.md']);
    });

    it.each([
        ['has no header', 'broken/SKILL.md', '# No header\n'],
        ['has frontmatter that does not parse', 'broken/SKILL.md', '---\nname: [\n---\n'],
        ['has no description', 'broken/SKILL.md', '---\nname: broken\n---\n'],
        ['is named unlike its folder', 'broken/SKILL.md', manifest('other')],
        ['has a name the specification refuses', 'Broken/SKILL.md', manifest('Broken')],
        ['is the skills folder itself', 'SKILL.md', manifest('skills')]
    ])('leaves out, and logs, a skill that %s', async (_case, path, content) => {
        expect.assertions(2);

        const warn = vi.spyOn((service as unknown as { log: BaseLogger }).log, 'warn');

        seed(path, content);
        seed('fine/SKILL.md', manifest('fine'));

        expect((await service.list(kb, at())).map((skill) => skill.name)).toEqual(['fine']);
        expect(warn).toHaveBeenCalledWith('Skill left out.', expect.objectContaining({
            event: 'KB_SKILL_SKIPPED',
            knowledgeBase: kb.id,
            revision: 'c1',
            skill: path
        }));
    });

    it('leaves out a skill of more than 512 files', async () => {
        expect.assertions(1);

        seed('big/SKILL.md', manifest('big'));

        for (let index = 0; index < 512; index++) {
            seed(`big/${index}.md`, '');
        }

        expect(await service.list(kb, at())).toEqual([]);
    });

    it('leaves out a skill whose files are larger than 16 MiB', async () => {
        expect.assertions(1);

        seed('big/SKILL.md', manifest('big'));
        seed('big/data.txt', 'x'.repeat(16 * 1024 * 1024));

        expect(await service.list(kb, at())).toEqual([]);
    });

    it('reads a revision once, and again at the next one', async () => {
        expect.assertions(3);

        const list = vi.spyOn(source.folders, 'list');

        seed('one/SKILL.md', manifest('one'));
        seed('two/SKILL.md', manifest('two'), 'c2');

        await service.list(kb, at());

        expect((await service.list(kb, at())).map((skill) => skill.name)).toEqual(['one']);
        expect((await service.list(kb, at('c2'))).map((skill) => skill.name)).toEqual(['two']);
        expect(list).toHaveBeenCalledTimes(2);
    });

    it('does not keep a failed read', async () => {
        expect.assertions(2);

        seed('one/SKILL.md', manifest('one'));
        vi.spyOn(source.folders, 'list').mockRejectedValueOnce(new Error('source down'));

        await expect(service.list(kb, at())).rejects.toThrow('source down');
        expect(await service.list(kb, at())).toHaveLength(1);
    });

    it('answers 501 for a source that cannot read folders', async () => {
        expect.assertions(1);

        vi.spyOn(PlatformTest.get<SourceAdapterFactory>(SourceAdapterFactory), 'get')
            .mockReturnValue({ changes: () => Promise.reject(new Error('not read here')) });

        await expect((async () => service.list(kb, at()))()).rejects.toBeInstanceOf(NotImplemented);
    });

    it('reads a file of a skill, with its bytes', async () => {
        expect.assertions(1);

        seed('one/SKILL.md', manifest('one'));
        seed('one/run.sh', 'echo one\n');

        expect(await service.read(kb, at(), 'one/run.sh')).toEqual(expect.objectContaining({
            path: 'one/run.sh',
            digest: digest('echo one\n'),
            bytes: Buffer.from('echo one\n')
        }));
    });

    it('reads nothing but a skill\'s files', async () => {
        expect.assertions(4);

        const read: SourceFolderReader['read'] = source.folders.read.bind(source.folders);
        const spy = vi.spyOn(source.folders, 'read').mockImplementation(read);

        seed('one/SKILL.md', manifest('one'));
        seed('loose.md', '# Loose\n');
        source.seed('c1', 'content/notes.md', '# Outside\n');
        await service.list(kb, at());
        spy.mockClear();

        expect(await service.read(kb, at(), 'loose.md')).toBeNull();
        expect(await service.read(kb, at(), '../../notes.md')).toBeNull();
        expect(await service.read(kb, at(), 'content/notes.md')).toBeNull();
        expect(spy).not.toHaveBeenCalled();
    });
});
