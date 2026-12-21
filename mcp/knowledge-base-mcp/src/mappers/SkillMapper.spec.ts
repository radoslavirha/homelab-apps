import { Serializer } from '@radoslavirha/tsed-common';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SkillDTO } from '../endpoints/knowledge-base-api/dto/SkillDTO.js';
import { SkillFileResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillFileResponseDTO.js';
import { SkillMapper } from './SkillMapper.js';

describe('SkillMapper', () => {
    let mapper: SkillMapper;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<SkillMapper>(SkillMapper);
    });
    afterEach(PlatformTest.reset);

    it('turns a skill into an entry whose URI is `skill://` and the path of its `SKILL.md`, its files listed by URI', () => {
        expect.assertions(1);

        const skill = Serializer.deserialize({
            path: 'writing-specs',
            name: 'writing-specs',
            description: 'How to write a spec.',
            frontmatter: { name: 'writing-specs', description: 'How to write a spec.' },
            resources: [
                { path: 'writing-specs/SKILL.md', size: 12, digest: 'sha256:aa' },
                { path: 'writing-specs/reference/template.md', size: 7, digest: 'sha256:bb' }
            ]
        }, SkillDTO);

        expect(mapper.toSkill(skill)).toEqual({
            uri: 'skill://writing-specs/SKILL.md',
            frontmatter: { name: 'writing-specs', description: 'How to write a spec.' },
            resources: [
                { uri: 'skill://writing-specs/SKILL.md', size: 12, digest: 'sha256:aa' },
                { uri: 'skill://writing-specs/reference/template.md', size: 7, digest: 'sha256:bb' }
            ]
        });
    });

    it('encodes each path segment but not the slashes, and decodes it back', () => {
        expect.assertions(2);

        expect(mapper.toUri('my skill/notes #1.md')).toBe('skill://my%20skill/notes%20%231.md');
        expect(mapper.toPath('skill://my%20skill/notes%20%231.md')).toBe('my skill/notes #1.md');
    });

    it('returns a text file as `text`', () => {
        expect.assertions(1);

        const file = Serializer.deserialize({ kb: 'development', revision: 'r1', path: 'a/SKILL.md', size: 3, digest: 'sha256:aa', text: 'abc', blob: null }, SkillFileResponseDTO);

        expect(mapper.toContents(file)).toEqual({ text: 'abc' });
    });

    it('returns any other file as its bytes, decoded from base64', () => {
        expect.assertions(1);

        const file = Serializer.deserialize({ kb: 'development', revision: 'r1', path: 'a/logo.png', size: 3, digest: 'sha256:aa', text: null, blob: Buffer.from([1, 2, 3]).toString('base64') }, SkillFileResponseDTO);

        expect(mapper.toContents(file)).toEqual({ bytes: Buffer.from([1, 2, 3]) });
    });
});
