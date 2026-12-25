import { CommonUtils } from '@radoslavirha/utils';
import { runInContext } from '@tsed/di';
import { Forbidden } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WriteHandler } from '../handlers/WriteHandler.js';
import { WriteInput } from '../models/WriteInput.js';
import { WriteOutput } from '../models/WriteOutput.js';
import { TEST_ROLES } from '../test/fixtures.js';
import { WriteTool } from '../tools/WriteTool.js';

/** Runs `fn` as a request to /development by a caller holding `roles`, as platform-mcp's dispatch would. */
const asCallerWith = <T>(roles: string[], fn: () => T): Promise<T> => {
    const auth = { extra: { principal: { subject: 's', kind: 'human', roles, issuer: 'https://issuer.test/' } } };
    const ctx = PlatformTest.createRequestContext({ event: { request: PlatformTest.createRequest({ url: '/development', originalUrl: '/development', auth }), response: PlatformTest.createResponse() } });

    return runInContext(ctx, fn);
};

const DOCUMENT = CommonUtils.buildModelPartial(WriteInput, { id: 'notes/x.md', content: '# X' });

/**
 * The per-call check behind `tools/list`'s filter: a caller is never shown a tool above its level,
 * so through MCP the tool is simply not there. Called on the tool itself, the check still holds.
 */
describe('RoleInterceptor', () => {
    let tool: WriteTool;
    let handler: WriteHandler;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        tool = PlatformTest.get<WriteTool>(WriteTool);
        handler = PlatformTest.get<WriteHandler>(WriteHandler);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('refuses a caller below the tool\'s level before its handler runs', async () => {
        expect.assertions(2);

        const execute = vi.spyOn(handler, 'execute');

        await expect(asCallerWith([TEST_ROLES.READER], () => tool.write(DOCUMENT))).rejects.toThrow(new Forbidden('Insufficient permissions.'));
        expect(execute).not.toHaveBeenCalled();
    });

    it('lets a caller holding the tool\'s level through to its handler', async () => {
        expect.assertions(1);

        const execute = vi.spyOn(handler, 'execute').mockResolvedValue(CommonUtils.buildModelStrict(WriteOutput, { id: 'notes/x.md', version: 'b1', commit: 'c1' }));

        await asCallerWith([TEST_ROLES.EDITOR], () => tool.write(DOCUMENT));

        expect(execute).toHaveBeenCalledTimes(1);
    });
});
