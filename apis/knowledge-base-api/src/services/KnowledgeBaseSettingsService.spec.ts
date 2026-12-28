import { CommonUtils } from '@radoslavirha/utils';
import { ServiceUnavailable } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import { InvalidSettingsError } from '../sources/InvalidSettingsError.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { ConfigService } from './ConfigService.js';
import { KnowledgeBaseSettingsService } from './KnowledgeBaseSettingsService.js';

/** What `config/test.json` alone resolves to. */
const CONFIGURED = {
    contentType: 'MARKDOWN',
    conventionsPath: 'README.md',
    contentRoot: 'content/',
    mirrorRoot: 'mirror/',
    exclude: [],
    extensions: ['.md'],
    linksExclude: []
};

describe('KnowledgeBaseSettingsService', () => {
    let sources: FakeSourceAdapterFactory;
    let service: KnowledgeBaseSettingsService;
    let kb: KnowledgeBaseConfig;
    let cursor: string | null;
    let cursorFailure: Error | undefined;

    /** The `kb.yaml` reads, by revision. */
    const kbYamlReads = (): (string | undefined)[] =>
        sources.adapter.fileReads.filter((read) => read.path === 'kb.yaml').map((read) => read.revision);

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        sources = new FakeSourceAdapterFactory();
        cursor = 'c1';
        cursorFailure = undefined;
        service = await PlatformTest.invoke<KnowledgeBaseSettingsService>(KnowledgeBaseSettingsService, [
            { token: SourceAdapterFactory, use: sources },
            { token: KnowledgeBaseRepository, use: { getCursor: () => CommonUtils.isUndefined(cursorFailure) ? Promise.resolve(cursor) : Promise.reject(cursorFailure) } }
        ]);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('at', () => {
        it('falls back to the API config for what the repository leaves out', async () => {
            expect.assertions(1);

            await expect(service.at(kb, 'c1')).resolves.toEqual(CONFIGURED);
        });

        it('lets every value of the repository win over the API config', async () => {
            expect.assertions(1);
            sources.adapter.seed('c1', 'kb.yaml', [
                'id: development',
                'conventionsPath: docs/RULES.md',
                'skillsPath: docs/.agents/skills/',
                'exclude: [docs/drafts/]',
                'extensions: [.mdx]',
                'links:',
                '  exclude: ["**/CHANGELOG.md"]',
                'impact:',
                '  keys: [needs]',
                'mirror:',
                '  root: copies/'
            ].join('\n'));
            sources.adapter.seed('c1', '.ok/config.yml', 'content:\n  dir: docs\n');

            await expect(service.at(kb, 'c1')).resolves.toEqual({
                contentType: 'MARKDOWN',
                conventionsPath: 'docs/RULES.md',
                contentRoot: 'docs/',
                mirrorRoot: 'copies/',
                exclude: ['docs/drafts/'],
                extensions: ['.mdx'],
                linksExclude: ['**/CHANGELOG.md'],
                impactKeys: ['needs'],
                skillsPath: 'docs/.agents/skills/'
            });
        });

        it('takes the content root from the repository alone', async () => {
            expect.assertions(1);
            sources.adapter.seed('c1', 'kb.yaml', 'contentRoot: docs/\n');

            await expect(service.at({ ...kb, git: { ...kb.git, contentRoot: undefined } }, 'c1')).resolves.toMatchObject({ contentRoot: 'docs/' });
        });

        it('refuses a knowledge base without a content root anywhere', async () => {
            expect.assertions(1);

            await expect(service.at({ ...kb, git: { ...kb.git, contentRoot: undefined } }, 'c1')).rejects.toThrow(InvalidSettingsError);
        });

        it.each([
            'mirror:\n  root: content/copies/\n',
            'contentRoot: mirror/\n'
        ])('refuses roots that overlap once merged: %s', async (kbYaml) => {
            expect.assertions(1);
            sources.adapter.seed('c1', 'kb.yaml', kbYaml);

            await expect(service.at(kb, 'c1')).rejects.toThrow('may not lie inside one another');
        });

        it('resolves a revision once and reads a new one', async () => {
            expect.assertions(4);
            sources.adapter.seed('c2', 'kb.yaml', 'conventionsPath: CHANGED.md\n');

            await expect(service.at(kb, 'c1')).resolves.toEqual(CONFIGURED);
            await expect(service.at(kb, 'c1')).resolves.toEqual(CONFIGURED);
            await expect(service.at(kb, 'c2')).resolves.toMatchObject({ conventionsPath: 'CHANGED.md' });

            expect(kbYamlReads()).toEqual(['c1', 'c2']);
        });

        it('keeps invalid settings of a revision', async () => {
            expect.assertions(3);
            sources.adapter.seed('c1', 'kb.yaml', 'layout: WIKI\n');

            await expect(service.at(kb, 'c1')).rejects.toThrow(InvalidSettingsError);
            await expect(service.at(kb, 'c1')).rejects.toThrow(InvalidSettingsError);

            expect(kbYamlReads()).toEqual(['c1']);
        });

        it('does not keep a failed read', async () => {
            expect.assertions(2);
            sources.adapter.fileFailure = new Error('unreachable');

            await expect(service.at(kb, 'c1')).rejects.toBe(sources.adapter.fileFailure);
            sources.adapter.fileFailure = undefined;
            await expect(service.at(kb, 'c1')).resolves.toEqual(CONFIGURED);
        });

        it('cancels the read with the signal', async () => {
            expect.assertions(1);
            const reason = new Error('stopped');

            await expect(service.at(kb, 'c1', AbortSignal.abort(reason))).rejects.toBe(reason);
        });

        it('applies the API config alone for a source that declares no settings', async () => {
            expect.assertions(1);
            vi.spyOn(sources, 'get').mockReturnValue({ changes: sources.adapter.changes });

            await expect(service.at(kb, 'c1')).resolves.toEqual(CONFIGURED);
        });
    });

    describe('layout', () => {
        it('keeps the API config\'s rule set when kb.yaml names none, without reading the bundle', async () => {
            expect.assertions(2);

            await expect(service.at({ ...kb, layout: KnowledgeBaseLayout.OkfV03 }, 'c1')).resolves.toMatchObject({ layout: 'OKF_V0_3' });

            expect(sources.adapter.fileReads.map((read) => read.path)).not.toContain('content/index.md');
        });

        it('takes the version from okf_version in the index of the content root', async () => {
            expect.assertions(2);
            sources.adapter.seed('c1', 'kb.yaml', 'layout: OKF\ncontentRoot: docs/\n');
            sources.adapter.seed('c1', 'docs/index.md', '---\nokf_version: "0.3"\n---\n# Docs\n');

            await expect(service.at(kb, 'c1')).resolves.toMatchObject({ layout: 'OKF_V0_3' });

            expect(sources.adapter.fileReads).toContainEqual({ path: 'docs/index.md', revision: 'c1' });
        });

        it.each([
            ['an unknown version', '---\nokf_version: "9.9"\n---\n'],
            ['no version', '# Index\n'],
            ['no index at all', null]
        ])('applies the newest rules for %s', async (_case, index) => {
            expect.assertions(1);
            sources.adapter.seed('c1', 'kb.yaml', 'layout: OKF\n');

            if (CommonUtils.notNull(index)) {
                sources.adapter.seed('c1', 'content/index.md', index);
            }

            await expect(service.at(kb, 'c1')).resolves.toMatchObject({ layout: 'OKF_V0_3' });
        });
    });

    describe('require', () => {
        it('resolves at the indexed revision', async () => {
            expect.assertions(2);

            await expect(service.require(kb)).resolves.toEqual(CONFIGURED);

            expect(kbYamlReads()).toEqual(['c1']);
        });

        it('resolves at the source\'s head before the first index run', async () => {
            expect.assertions(2);
            cursor = null;

            await expect(service.require(kb)).resolves.toEqual(CONFIGURED);

            expect(kbYamlReads()).toEqual(['c0']);
        });

        it('answers 503 for invalid settings', async () => {
            expect.assertions(1);
            sources.adapter.seed('c1', 'kb.yaml', 'layout: WIKI\n');

            await expect(service.require(kb)).rejects.toThrow(ServiceUnavailable);
        });

        it('answers 503 for a source that reports no revision', async () => {
            expect.assertions(1);
            cursor = null;
            vi.spyOn(sources, 'get').mockReturnValue({ changes: sources.adapter.changes });

            await expect(service.require(kb)).rejects.toThrow('its source reports no revision');
        });

        it('lets a failed cursor read through as itself', async () => {
            expect.assertions(1);
            cursorFailure = new Error('database unreachable');

            await expect(service.require(kb)).rejects.toBe(cursorFailure);
        });
    });

    describe('find and served', () => {
        it('find answers null where require is a 503, and passes other failures on', async () => {
            expect.assertions(3);

            await expect(service.find(kb)).resolves.toEqual(CONFIGURED);
            sources.adapter.seed('c2', 'kb.yaml', 'layout: WIKI\n');
            cursor = 'c2';
            await expect(service.find(kb)).resolves.toBeNull();
            cursorFailure = new Error('database unreachable');
            await expect(service.find(kb)).rejects.toBe(cursorFailure);
        });

        it('served leaves out the knowledge bases that do not resolve, and refuses when none does', async () => {
            expect.assertions(3);
            const broken = { ...kb, id: 'broken', git: { ...kb.git, contentRoot: undefined } };

            await expect(service.served([broken, kb])).resolves.toEqual([kb]);
            await expect(service.served([broken])).rejects.toThrow(ServiceUnavailable);
            await expect(service.served([])).resolves.toEqual([]);
        });
    });
});
