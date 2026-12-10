import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBasesGetResponse } from '../models/KnowledgeBasesGetResponse.js';
import { KnowledgeBaseSummary } from '../models/KnowledgeBaseSummary.js';
import { ConfigService } from '../services/ConfigService.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import { KnowledgeBaseMapper } from './KnowledgeBaseMapper.js';

describe('KnowledgeBaseMapper', () => {
    let mapper: KnowledgeBaseMapper;
    let config: KnowledgeBaseConfig;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<KnowledgeBaseMapper>(KnowledgeBaseMapper);
        [config] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
    });
    afterEach(PlatformTest.reset);

    it('maps a knowledge base with its level, roots and repository', () => {
        const response = mapper.toResponse([{
            config,
            linkId: 'dev-link',
            level: KnowledgeBaseRole.Editor,
            roots: { [SourceRoot.Content]: 'content/', [SourceRoot.Mirror]: 'mirror/' },
            repository: { name: 'someone/kb', branch: 'main', webUrl: 'https://github.test/someone/kb' }
        }]);

        expect(response).toBeInstanceOf(KnowledgeBasesGetResponse);
        expect(response.knowledgeBases[0]).toBeInstanceOf(KnowledgeBaseSummary);
        expect(JSON.parse(JSON.stringify(response.knowledgeBases))).toEqual([{
            id: 'development',
            linkId: 'dev-link',
            level: 'EDITOR',
            repository: 'someone/kb',
            branch: 'main',
            contentRoot: 'content/',
            mirrorRoot: 'mirror/',
            webUrl: 'https://github.test/someone/kb'
        }]);
    });

    it('gives null for what a source without roots or a repository does not have', () => {
        const response = mapper.toResponse([{ config, linkId: 'dev', level: KnowledgeBaseRole.Reader, roots: {}, repository: null }]);

        expect(response.knowledgeBases[0]).toEqual(expect.objectContaining({ repository: null, branch: null, contentRoot: null, mirrorRoot: null, webUrl: null }));
    });
});
