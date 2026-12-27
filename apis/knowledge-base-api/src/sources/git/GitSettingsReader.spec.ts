import { CommonUtils } from '@radoslavirha/utils';
import { beforeEach, describe, expect, it } from 'vitest';
import { InvalidSettingsError } from '../InvalidSettingsError.js';
import type { SourceFile } from '../SourceWriter.js';
import { GitSettingsReader } from './GitSettingsReader.js';

describe('GitSettingsReader', () => {
    let files: Map<string, string>;
    let reads: (string | undefined)[];
    let reader: GitSettingsReader;

    beforeEach(() => {
        files = new Map();
        reads = [];
        reader = new GitSettingsReader({
            read: (path, commit): Promise<SourceFile | null> => {
                reads.push(commit);
                const content = files.get(path);

                return Promise.resolve(CommonUtils.isUndefined(content) ? null : { content, version: path });
            }
        });
    });

    it('declares nothing for a repository with neither file, asking at the commit', async () => {
        expect.assertions(2);

        await expect(reader.read('c1')).resolves.toEqual({});

        expect(reads).toEqual(['c1', 'c1']);
    });

    it('reads every setting of kb.yaml and leaves other keys alone', async () => {
        expect.assertions(1);
        files.set('kb.yaml', [
            'id: development',
            'contentType: MARKDOWN',
            'layout: OKF',
            'conventionsPath: README.md',
            'skillsPath: docs/.agents/skills/',
            'contentRoot: docs/',
            'exclude: [docs/drafts/]',
            'extensions: [.md, .mdx]',
            'mirror:',
            '  root: copies/',
            '  sources:',
            '    - repo: homelab',
            'links:',
            '  exclude: ["**/CHANGELOG.md"]',
            'impact:',
            '  keys: [needs, uses]',
            'future: true'
        ].join('\n'));

        await expect(reader.read('c1')).resolves.toStrictEqual({
            contentType: 'MARKDOWN',
            layout: 'OKF',
            conventionsPath: 'README.md',
            skillsPath: 'docs/.agents/skills/',
            contentRoot: 'docs/',
            exclude: ['docs/drafts/'],
            extensions: ['.md', '.mdx'],
            mirrorRoot: 'copies/',
            linksExclude: ['**/CHANGELOG.md'],
            impactKeys: ['needs', 'uses']
        });
    });

    it('tells an impact block without keys from no block', async () => {
        expect.assertions(2);
        files.set('kb.yaml', 'impact:\n  keys: []\n');

        expect((await reader.read('c1')).impactKeys).toEqual([]);

        files.set('kb.yaml', 'id: development\n');

        expect((await reader.read('c1')).impactKeys).toBeUndefined();
    });

    it.each(['content', 'content/', './content'])('takes content.dir "%s" as the root content/', async (dir) => {
        expect.assertions(1);
        files.set('.ok/config.yml', `content:\n  dir: ${dir}\n`);

        await expect(reader.read('c1')).resolves.toMatchObject({ contentRoot: 'content/' });
    });

    it('accepts content.dir and contentRoot naming the same folder', async () => {
        expect.assertions(1);
        files.set('.ok/config.yml', 'content:\n  dir: content\n');
        files.set('kb.yaml', 'contentRoot: content/\n');

        await expect(reader.read('c1')).resolves.toMatchObject({ contentRoot: 'content/' });
    });

    it('refuses content.dir and contentRoot naming different folders', async () => {
        expect.assertions(2);
        files.set('.ok/config.yml', 'content:\n  dir: content\n');
        files.set('kb.yaml', 'contentRoot: docs/\n');

        await expect(reader.read('c1')).rejects.toThrow(InvalidSettingsError);
        await expect(reader.read('c1')).rejects.toThrow('they must name the same folder');
    });

    it.each([
        ['is not YAML', 'layout: [\n'],
        ['is not a mapping', 'development\n'],
        ['has an unknown layout', 'layout: WIKI\n'],
        ['names a rule set as the layout', 'layout: OKF_V0_3\n'],
        ['has an unknown contentType', 'contentType: PDF\n'],
        ['has a root without /', 'contentRoot: content\n'],
        ['has a skillsPath without /', 'skillsPath: skills\n'],
        ['has a mirror root outside the repository', 'mirror:\n  root: ../copies/\n'],
        ['has a conventionsPath with a leading /', 'conventionsPath: /README.md\n'],
        ['has an extension without .', 'extensions: [md]\n'],
        ['has an impact block that misspells keys', 'impact:\n  key: [needs]\n'],
        ['has an empty impact key', 'impact:\n  keys: [""]\n']
    ])('refuses a kb.yaml that %s', async (_case, content) => {
        expect.assertions(1);
        files.set('kb.yaml', content);

        await expect(reader.read('c1')).rejects.toThrow(InvalidSettingsError);
    });

    it.each(['', 'content: [\n', 'content:\n  dir: 1\n', 'content: {}\n'])('takes no content root from the config "%s"', async (config) => {
        expect.assertions(1);
        files.set('.ok/config.yml', config);

        await expect(reader.read('c1')).resolves.toEqual({});
    });

    it('takes an empty kb.yaml as declaring nothing', async () => {
        expect.assertions(1);
        files.set('kb.yaml', '');

        await expect(reader.read('c1')).resolves.toEqual({});
    });
});
