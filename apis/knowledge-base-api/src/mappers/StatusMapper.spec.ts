import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppliesTo } from '../rules/AppliesTo.js';
import { JsonSchemaValidator } from '../rules/JsonSchemaValidator.js';
import type { EmbeddingModelConfig } from '../models/config/EmbeddingsConfig.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { RunOutcome } from '../models/RunOutcome.enum.js';
import { StatusGetResponse } from '../models/StatusGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import { KnowledgeBaseDTO } from '../storage/postgres/dto/KnowledgeBaseDTO.js';
import { KnowledgeBaseStatsDTO } from '../storage/postgres/dto/KnowledgeBaseStatsDTO.js';
import { StatusMapper } from './StatusMapper.js';

const STARTED = new Date('2026-10-15T08:00:00Z');
const FINISHED = new Date('2026-10-15T08:01:00Z');

const row = (overrides: Partial<KnowledgeBaseDTO> = {}): KnowledgeBaseDTO => CommonUtils.buildModelStrict(KnowledgeBaseDTO, {
    id: 'development',
    source: 'GIT',
    tsConfig: 'english',
    cursor: 'abc',
    lastRunStartedAt: STARTED,
    lastRunFinishedAt: FINISHED,
    lastRunOutcome: RunOutcome.Success,
    lastRunError: null,
    lastSuccessAt: FINISHED,
    ...overrides
});

const roots = { [SourceRoot.Content]: 'content/', [SourceRoot.Mirror]: 'mirror/' };

const stats = CommonUtils.buildModelStrict(KnowledgeBaseStatsDTO, {
    documents: 3,
    chunks: 10,
    areas: [],
    embedded: [{ model: 'test-embed:v1', chunks: 7 }]
});

describe('StatusMapper', () => {
    let mapper: StatusMapper;
    let config: KnowledgeBaseConfig;
    let models: EmbeddingModelConfig[];

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<StatusMapper>(StatusMapper);
        ({ knowledgeBases: [config], embeddings: { models } } = PlatformTest.get<ConfigService>(ConfigService).config);
    });
    afterEach(PlatformTest.reset);

    it('maps the row and counts, with pending chunks per model and the first model active', () => {
        const status = mapper.toKnowledgeBase({ config: { ...config, models: ['test-embed:v1', 'other:1b'] }, roots, row: row(), stats, models, rules: null });

        expect(status).toEqual(expect.objectContaining({
            id: 'development',
            source: 'GIT',
            cursor: 'abc',
            lastRun: expect.objectContaining({ startedAt: STARTED, finishedAt: FINISHED, outcome: RunOutcome.Success, error: null }),
            lastSuccessAt: FINISHED,
            documents: 3,
            chunks: 10
        }));
        expect(status.models).toEqual([
            expect.objectContaining({ name: 'test-embed:v1', dimensions: 4, active: true, embedded: 7, pending: 3 }),
            expect.objectContaining({ name: 'other:1b', dimensions: 0, active: false, embedded: 0, pending: 10 })
        ]);
    });

    it('has no last run before the first one started, and no row before the first boot wrote it', () => {
        expect(mapper.toKnowledgeBase({ config, roots, row: row({ lastRunStartedAt: null }), stats, models, rules: null }).lastRun).toBeNull();
        expect(mapper.toKnowledgeBase({ config, roots, row: undefined, stats, models, rules: null })).toEqual(expect.objectContaining({ cursor: null, rules: null, lastRun: null, lastSuccessAt: null }));
    });

    it('shows the source\'s content root and mirror root, the mirror root null when the source has none', () => {
        expect(mapper.toKnowledgeBase({ config, roots, row: row(), stats, models, rules: null })).toEqual(expect.objectContaining({ contentRoot: 'content/', mirrorRoot: 'mirror/' }));
        expect(mapper.toKnowledgeBase({ config, roots: { [SourceRoot.Content]: 'content/' }, row: row(), stats, models, rules: null }))
            .toEqual(expect.objectContaining({ contentRoot: 'content/', mirrorRoot: null }));
    });

    it('shows the rules: each mapping, whether its schema file loaded, and the errors', () => {
        const rules = {
            revision: 'abc',
            config: true,
            enabled: true,
            mappings: [
                { file: '.ok/schemas/spec.schema.json', appliesTo: ['specs/**', '!**/index'], enabled: true, scope: AppliesTo.compile(['specs/**', '!**/index'], []) },
                { file: '.ok/schemas/gone.schema.json', appliesTo: [], enabled: false, scope: AppliesTo.compile([], []) }
            ],
            schemas: new Map([['.ok/schemas/spec.schema.json', { type: 'object' }]]),
            validators: new Map([['.ok/schemas/spec.schema.json', JsonSchemaValidator.compile({ type: 'object' })]]),
            errors: [{ file: '.ok/schemas/gone.schema.json', message: 'Not found at this revision.' }]
        };

        expect(mapper.toKnowledgeBase({ config, roots, row: row(), stats, models, rules }).rules).toEqual({
            commit: 'abc',
            config: true,
            enabled: true,
            mappings: [
                { file: '.ok/schemas/spec.schema.json', appliesTo: ['specs/**', '!**/index'], enabled: true, loaded: true },
                { file: '.ok/schemas/gone.schema.json', appliesTo: [], enabled: false, loaded: false }
            ],
            errors: [{ file: '.ok/schemas/gone.schema.json', message: 'Not found at this revision.' }]
        });
    });

    it('builds the GET /status response', () => {
        const response = mapper.toResponse({ enabled: true, intervalMs: 300_000, running: false }, [{ config, roots, row: row(), stats, models, rules: null }]);

        expect(response).toBeInstanceOf(StatusGetResponse);
        expect(response.indexer).toEqual(expect.objectContaining({ enabled: true, intervalMs: 300_000, running: false }));
    });
});
