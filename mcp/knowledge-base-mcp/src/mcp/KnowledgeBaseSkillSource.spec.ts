import { Serializer } from '@radoslavirha/tsed-common';
import { Forbidden } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SkillFileResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillFileResponseDTO.js';
import { SkillsResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { KnowledgeBaseSkillSource } from './KnowledgeBaseSkillSource.js';

const SKILLS = Serializer.deserialize({
    kb: 'development',
    revision: 'r1',
    skills: [{
        path: 'writing-specs',
        name: 'writing-specs',
        description: 'How to write a spec.',
        frontmatter: { name: 'writing-specs', description: 'How to write a spec.' },
        resources: [
            { path: 'writing-specs/SKILL.md', size: 12, digest: 'sha256:aa' },
            { path: 'writing-specs/reference/template.md', size: 7, digest: 'sha256:bb' }
        ]
    }]
}, SkillsResponseDTO);

describe('KnowledgeBaseSkillSource', () => {
    let source: KnowledgeBaseSkillSource;
    let api: KnowledgeBaseApiEndpoint;
    let endpoint: McpEndpointService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
        endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);
        source = PlatformTest.get<KnowledgeBaseSkillSource>(KnowledgeBaseSkillSource);

        vi.spyOn(endpoint, 'knowledgeBase').mockReturnValue('development');
        vi.spyOn(endpoint, 'requireRole').mockReturnValue(undefined);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists the skills of the endpoint\'s knowledge base, never one the caller names', async () => {
        expect.assertions(3);

        const skills = vi.spyOn(api, 'skills').mockResolvedValue(SKILLS);

        const { skills: listed } = await source.list();

        expect(skills).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
        expect(listed.map(({ uri }) => uri)).toEqual(['skill://writing-specs/SKILL.md']);
        expect(listed[0].resources).toHaveLength(2);
    });

    it('needs the reader role to list, and then does not call the API', async () => {
        expect.assertions(3);

        const require = vi.spyOn(endpoint, 'requireRole').mockImplementation(() => {
            throw new Forbidden('Insufficient permissions.');
        });
        const skills = vi.spyOn(api, 'skills');

        await expect(source.list()).rejects.toBeInstanceOf(Forbidden);
        expect(require).toHaveBeenCalledWith(KnowledgeBaseRole.Reader);
        expect(skills).not.toHaveBeenCalled();
    });

    it('gets a skill by its `SKILL.md` URI', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'skills').mockResolvedValue(SKILLS);

        expect((await source.get('skill://writing-specs/SKILL.md'))?.frontmatter).toEqual({ name: 'writing-specs', description: 'How to write a spec.' });
        expect(await source.get('skill://nope/SKILL.md')).toBeUndefined();
    });

    it('reads a file the skill lists, by its path in the skills folder', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'skills').mockResolvedValue(SKILLS);
        const file = vi.spyOn(api, 'skillFile').mockResolvedValue(Serializer.deserialize({
            kb: 'development',
            revision: 'r1',
            path: 'writing-specs/reference/template.md',
            size: 7,
            digest: 'sha256:bb',
            text: '# Spec',
            blob: null
        }, SkillFileResponseDTO));

        const result = await source.read('skill://writing-specs/reference/template.md');

        expect(file).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', path: 'writing-specs/reference/template.md' }));
        expect(result).toEqual({ text: '# Spec' });
    });

    it('reads no file a skill does not list, and does not ask the API for it', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'skills').mockResolvedValue(SKILLS);
        const file = vi.spyOn(api, 'skillFile');

        expect(await source.read('skill://writing-specs/../../secret.md')).toBeUndefined();
        expect(file).not.toHaveBeenCalled();
    });
});
