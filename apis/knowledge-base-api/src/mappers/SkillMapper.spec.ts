import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { SkillResource } from '../models/SkillResource.js';
import { SkillsFileGetResponse } from '../models/SkillsFileGetResponse.js';
import { SkillsGetResponse } from '../models/SkillsGetResponse.js';
import { SkillSummary } from '../models/SkillSummary.js';
import { ConfigService } from '../services/ConfigService.js';
import type { Skill, SkillFileContent } from '../services/SkillService.js';
import { SkillMapper } from './SkillMapper.js';

const SOURCE = { path: 'content/.agents/skills/specs/SKILL.md', version: 'blob' };

const file = (bytes: Buffer): SkillFileContent => ({ path: 'specs/file', size: bytes.length, digest: 'sha256:abc', source: SOURCE, bytes });

describe('SkillMapper', () => {
    let mapper: SkillMapper;
    let kb: KnowledgeBaseConfig;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<SkillMapper>(SkillMapper);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
    });
    afterEach(PlatformTest.reset);

    it('maps skills to summaries, without what only the source needs', () => {
        const skill: Skill = {
            path: 'kb/specs',
            name: 'specs',
            description: 'When to use specs.',
            frontmatter: { name: 'specs', description: 'When to use specs.', license: 'MIT' },
            files: [{ path: 'kb/specs/SKILL.md', size: 7, digest: 'sha256:abc', source: SOURCE }]
        };

        const response = mapper.toResponse(kb, 'c1', [skill]);

        expect(response).toBeInstanceOf(SkillsGetResponse);
        expect(response.skills[0]).toBeInstanceOf(SkillSummary);
        expect(response.skills[0].resources[0]).toBeInstanceOf(SkillResource);
        expect(response).toEqual({
            kb: kb.id,
            revision: 'c1',
            skills: [{
                path: 'kb/specs',
                name: 'specs',
                description: 'When to use specs.',
                frontmatter: { name: 'specs', description: 'When to use specs.', license: 'MIT' },
                resources: [{ path: 'kb/specs/SKILL.md', size: 7, digest: 'sha256:abc' }]
            }]
        });
    });

    it('gives a UTF-8 file as text', () => {
        const response = mapper.toFileResponse(kb, 'c1', file(Buffer.from('# Žluťoučký\n')));

        expect(response).toBeInstanceOf(SkillsFileGetResponse);
        expect(response).toEqual({ kb: kb.id, revision: 'c1', path: 'specs/file', size: 16, digest: 'sha256:abc', text: '# Žluťoučký\n', blob: null });
    });

    it('gives any other file as base64', () => {
        const bytes = Buffer.from([0x89, 0x50, 0x00, 0xff]);

        expect(mapper.toFileResponse(kb, 'c1', file(bytes))).toEqual(expect.objectContaining({ text: null, blob: bytes.toString('base64') }));
    });
});
