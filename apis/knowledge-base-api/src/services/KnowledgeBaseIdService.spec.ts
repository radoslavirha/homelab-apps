import { CommonUtils } from '@radoslavirha/utils';
import { ServiceUnavailable } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { ConfigService } from './ConfigService.js';
import { KnowledgeBaseIdService } from './KnowledgeBaseIdService.js';

const INVALID = new ServiceUnavailable('Knowledge base development is not served: no valid id in kb.yaml at its source root.');
const UNREADABLE = new ServiceUnavailable('Knowledge base development is not served: kb.yaml could not be read from its source.');

describe('KnowledgeBaseIdService', () => {
    let sources: FakeSourceAdapterFactory;
    let service: KnowledgeBaseIdService;
    let kb: KnowledgeBaseConfig;
    let cursor: string | null;
    let cursorFailure: Error | undefined;

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        sources = new FakeSourceAdapterFactory();
        cursor = 'c1';
        cursorFailure = undefined;
        service = await PlatformTest.invoke<KnowledgeBaseIdService>(KnowledgeBaseIdService, [
            { token: SourceAdapterFactory, use: sources },
            { token: KnowledgeBaseRepository, use: { getCursor: () => CommonUtils.isUndefined(cursorFailure) ? Promise.resolve(cursor) : Promise.reject(cursorFailure) } }
        ]);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('reads kb.yaml once per indexed revision', async () => {
        expect.assertions(4);
        sources.adapter.seed('c2', 'kb.yaml', 'id: renamed\n');

        await expect(service.require(kb)).resolves.toBe('development');
        await expect(service.require(kb)).resolves.toBe('development');
        cursor = 'c2';
        await expect(service.require(kb)).resolves.toBe('renamed');

        expect(sources.adapter.fileReads).toEqual([{ path: 'kb.yaml', revision: 'c1' }, { path: 'kb.yaml', revision: 'c2' }]);
    });

    it('reads at the source\'s head before the first index run', async () => {
        expect.assertions(2);
        cursor = null;

        await expect(service.require(kb)).resolves.toBe('development');

        expect(sources.adapter.fileReads).toEqual([{ path: 'kb.yaml', revision: 'c0' }]);
    });

    it.each([
        ['is missing', null],
        ['is not YAML', 'id: [\n'],
        ['is empty', ''],
        ['has no id', 'name: development\n'],
        ['has an id off the pattern', 'id: Not_Valid\n']
    ])('refuses a knowledge base whose kb.yaml %s', async (_case, content) => {
        expect.assertions(1);
        sources.adapter.kbYaml = content;

        await expect(service.require(kb)).rejects.toThrow(INVALID);
    });

    it('refuses a source that cannot read files', async () => {
        expect.assertions(1);
        vi.spyOn(sources, 'get').mockReturnValue({ changes: sources.adapter.changes });

        await expect(service.require(kb)).rejects.toThrow(INVALID);
    });

    it('does not keep a failed read', async () => {
        expect.assertions(2);
        sources.adapter.fileFailure = new Error('unreachable');

        await expect(service.require(kb)).rejects.toThrow(UNREADABLE);
        sources.adapter.fileFailure = undefined;
        await expect(service.require(kb)).resolves.toBe('development');
    });

    it('lets a failed cursor read through as itself, not as an unreadable kb.yaml', async () => {
        expect.assertions(2);
        cursorFailure = new Error('database unreachable');

        await expect(service.require(kb)).rejects.toBe(cursorFailure);
        expect(sources.adapter.fileReads).toEqual([]);
    });

    it('serves only the knowledge bases with an id, and fails when none has one', async () => {
        expect.assertions(2);
        const other = { ...kb, id: 'other' };
        const source = sources.adapter;
        vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
            (args[0] as KnowledgeBaseConfig).id === 'other' ? { changes: source.changes } : source);

        await expect(service.served([kb, other])).resolves.toEqual([kb]);
        await expect(service.served([other])).rejects.toThrow('Knowledge base other is not served');
    });
});
