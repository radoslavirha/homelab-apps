import type { Principal } from '@radoslavirha/auth';
import { PrincipalService } from '@radoslavirha/tsed-auth';
import { Forbidden, NotFound, Unauthorized } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// registers the AuthenticationService override bound to this API's config
import '../providers/AuthProvider.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { ConfigService } from './ConfigService.js';
import { KnowledgeBaseAccessService } from './KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from './KnowledgeBaseIdService.js';

const caller = (...roles: string[]): Principal => ({ subject: 's', kind: 'human', roles, issuer: 'i' });

const NOT_FOUND = new NotFound('Knowledge base not found.');
const FORBIDDEN = new Forbidden('Insufficient permissions.');

describe('KnowledgeBaseAccessService', () => {
    let access: KnowledgeBaseAccessService;
    let principals: PrincipalService;

    /** The caller of the request being handled, as `PrincipalService` would read it. */
    const callerHolds = (...roles: string[]): void => {
        vi.spyOn(principals, 'require').mockReturnValue(caller(...roles));
    };

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        // `config/test.json` has one knowledge base; three tell one mapping from another.
        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const [dev] = configService.config.knowledgeBases;
        const knowledgeBases: KnowledgeBaseConfig[] = [
            dev,
            { ...dev, id: 'home', roles: { READER: ['home.reader'], EDITOR: ['home.editor'], ADMIN: ['home.admin'] } },
            { ...dev, id: 'both', roles: { READER: ['knowledge-base-api.reader', 'home.reader'], EDITOR: ['knowledge-base-api.editor'], ADMIN: ['knowledge-base-api.admin'] } }
        ];

        vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...configService.config, knowledgeBases });
        principals = PlatformTest.get<PrincipalService>(PrincipalService);
        access = PlatformTest.get<KnowledgeBaseAccessService>(KnowledgeBaseAccessService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('readable', () => {
        it('gives a caller the knowledge bases whose READER roles it holds', () => {
            callerHolds('home.reader');

            expect(access.readable().map((kb) => kb.id)).toEqual(['home', 'both']);
        });

        it('is a 403 for a caller that may read none', () => {
            callerHolds('home.editor');

            expect(() => access.readable()).toThrow(FORBIDDEN);
        });

        it('answers 401 with no caller, rather than reading as one with no roles', () => {
            expect(() => access.readable()).toThrow(new Unauthorized('Authentication required.'));
        });
    });

    describe('resolve', () => {
        it('defaults to every knowledge base the caller holds the level in', () => {
            callerHolds('knowledge-base-api.reader');
            expect(access.resolve(undefined).map((kb) => kb.id)).toEqual(['development', 'both']);

            callerHolds('home.admin', 'knowledge-base-development.admin');
            expect(access.resolve(undefined, KnowledgeBaseRole.Admin).map((kb) => kb.id)).toEqual(['development', 'home']);
        });

        it('is a 403 when the caller holds the level in no knowledge base', () => {
            callerHolds('knowledge-base-api.reader', 'knowledge-base-api.editor');

            expect(() => access.resolve(undefined, KnowledgeBaseRole.Admin)).toThrow(FORBIDDEN);
        });

        it('narrows to the named ones, de-duplicated', () => {
            callerHolds('knowledge-base-api.reader');

            expect(access.resolve(' both,development,both ').map((kb) => kb.id)).toEqual(['both', 'development']);
        });

        it('grants a level through a role of this knowledge base alone', () => {
            callerHolds('home.editor');

            expect(access.resolve('home', KnowledgeBaseRole.Editor).map((kb) => kb.id)).toEqual(['home']);
        });

        it('checks each level on its own: an editor role does not read', () => {
            callerHolds('home.editor');

            expect(() => access.resolve('home')).toThrow(FORBIDDEN);
        });

        it('is a 403 for a knowledge base the caller sees but lacks the level in', () => {
            callerHolds('home.reader');

            expect(() => access.resolve('home', KnowledgeBaseRole.Editor)).toThrow(FORBIDDEN);
            expect(() => access.resolve('home', KnowledgeBaseRole.Admin)).toThrow(FORBIDDEN);
        });

        it('answers the same 404 for a knowledge base the caller holds no level in and a missing one', () => {
            callerHolds('knowledge-base-api.admin');

            expect(() => access.resolve('home', KnowledgeBaseRole.Admin)).toThrow(NOT_FOUND);
            expect(() => access.resolve('nope', KnowledgeBaseRole.Admin)).toThrow(NOT_FOUND);
        });

        it('refuses the whole request when one named knowledge base is refused', () => {
            callerHolds('home.reader');

            expect(() => access.resolve('home,development')).toThrow(NOT_FOUND);
        });
    });

    describe('level', () => {
        it('is the highest level the caller holds: admin, else editor, else reader', () => {
            const home = (): KnowledgeBaseConfig => access.resolve('home')[0];

            callerHolds('home.reader');
            expect(access.level(home())).toBe(KnowledgeBaseRole.Reader);

            callerHolds('home.reader', 'home.editor');
            expect(access.level(home())).toBe(KnowledgeBaseRole.Editor);

            callerHolds('home.reader', 'home.editor', 'home.admin');
            expect(access.level(home())).toBe(KnowledgeBaseRole.Admin);
        });
    });

    describe('serving', () => {
        it('requires an id of every named knowledge base', async () => {
            expect.assertions(1);
            callerHolds('home.reader');
            const refusal = new Error('no id');
            vi.spyOn(PlatformTest.get<KnowledgeBaseIdService>(KnowledgeBaseIdService), 'require').mockRejectedValue(refusal);

            await expect(access.serving('home')).rejects.toBe(refusal);
        });

        it('leaves the filtering to the id service when none is named', async () => {
            expect.assertions(2);
            callerHolds('home.reader');
            const served = vi.spyOn(PlatformTest.get<KnowledgeBaseIdService>(KnowledgeBaseIdService), 'served').mockResolvedValue([]);

            await expect(access.serving(undefined)).resolves.toEqual([]);
            expect(served.mock.calls[0][0].map((kb) => kb.id)).toEqual(['home', 'both']);
        });
    });
});
