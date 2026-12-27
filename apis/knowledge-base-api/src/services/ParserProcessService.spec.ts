import type { ChildProcess } from 'node:child_process';
import { Logger } from '@radoslavirha/tsed-logger';
import { ServiceUnavailable } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import workerpool from 'workerpool';
import { ContentType } from '../models/config/ContentType.enum.js';
import type { ParserConfig } from '../models/config/ParserConfig.js';
import { TestFakes } from '../test/TestFakes.js';
import { ConfigService } from './ConfigService.js';
import { DocumentParseError } from './DocumentParseError.js';
import { type DocumentParserInput, DocumentParserService } from './DocumentParserService.js';
import { ParserProcessService } from './ParserProcessService.js';

/** Against the real process: what reaches it, and what becomes of it when a text is too much. */
describe('ParserProcessService', () => {
    let parser: ParserProcessService;
    let limits: ParserConfig;

    const input = (content: string): DocumentParserInput => ({
        externalId: 'content/a.md',
        content,
        contentType: ContentType.Markdown,
        title: null,
        name: 'a',
        roots: { contentRoot: 'content/', mirrorRoot: 'mirror/' },
        maxChars: 3000,
        overlapChars: 0,
        withLinks: true,
        impactKeys: ['needs']
    });
    const NOTE = input('---\ntype: gotcha\nneeds: c.md\n---\n# Note\n\n## Fact\n\nSee [b](b.md).\n');

    /** The processes started so far, oldest first. `workerpool` does not type them. */
    const processes = (): ChildProcess[] => vi.mocked(workerpool.pool).mock.settledResults
        .map(({ value }) => (value as unknown as { started: ChildProcess[] }).started)
        .flat();
    const alive = (): ChildProcess[] => processes().filter((child) => child.exitCode === null && child.signalCode === null);
    const wait = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const { config } = configService;
        const { pool } = workerpool;

        limits = { ...config.parser };
        vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, parser: limits });
        vi.spyOn(workerpool, 'pool').mockImplementation((...args: unknown[]) => {
            const created = (pool as unknown as (...all: unknown[]) => { workers: { worker: ChildProcess }[]; started: ChildProcess[] })(...args);
            const push = created.workers.push.bind(created.workers);

            created.started = [];
            created.workers.push = (...added) => {
                created.started.push(...added.map(({ worker }) => worker));

                return push(...added);
            };

            return created as never;
        });
        parser = PlatformTest.get<ParserProcessService>(ParserProcessService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('answers what the parser answers, from one process that stays', async () => {
        expect.assertions(5);

        const local = PlatformTest.get<DocumentParserService>(DocumentParserService);

        await expect(parser.parse(NOTE)).resolves.toEqual(local.parse(NOTE));
        await expect(parser.check(NOTE)).resolves.toEqual(await local.check(NOTE));
        await expect(parser.scan('password: hunter2hunter2')).resolves.toEqual({ line: 1, kind: 'a secret with its value' });
        // Joined here, so that no scanner takes the source for a leak.
        await expect(parser.scan(['AK', 'IA', 'Z7Q2M4X9K1B8T3WP'].join(''))).resolves.toEqual({ line: 1, kind: 'a known secret format (aws)' });
        expect(processes()).toHaveLength(1);
    });

    it('gives the process a heap limit and nothing of the server\'s environment', async () => {
        expect.assertions(2);

        await parser.scan('text');

        const { forkOpts } = vi.mocked(workerpool.pool).mock.calls[0][1 as never] as { forkOpts: { env: object; execArgv: string[] } };

        expect(Object.keys(forkOpts.env)).toEqual(['SWCRC']);
        expect(forkOpts.execArgv).toContain(`--max-old-space-size=${limits.maxHeapMb}`);
    });

    it('fails a document that takes longer than the limit, and parses the next one', async () => {
        expect.assertions(4);

        await parser.scan('text');
        limits.timeoutMs = 100;

        const result = parser.parse(input(TestFakes.longDocument(1500)));

        await expect(result).rejects.toBeInstanceOf(DocumentParseError);
        await expect(result).rejects.toThrow('takes longer than 0.1 s to process');
        expect(alive()).toEqual([]);

        limits.timeoutMs = 10_000;
        await expect(parser.parse(NOTE)).resolves.toMatchObject({ title: 'Note' });
    });

    it('fails a document that needs more memory than the limit, and parses the next one', async () => {
        expect.assertions(3);

        // The heap has to fill up before the time is over, on a slow machine too.
        limits.maxHeapMb = 64;
        limits.timeoutMs = 90_000;

        const result = parser.parse(input(TestFakes.longDocument(20_000)));

        await expect(result).rejects.toBeInstanceOf(DocumentParseError);
        await expect(result).rejects.toThrow('needs more memory to process than is allowed');
        await expect(parser.parse(NOTE)).resolves.toMatchObject({ title: 'Note' });
    }, 120_000);

    it('fails a document whose parser throws, naming the error', async () => {
        expect.assertions(2);

        const result = parser.parse({ ...NOTE, content: null as never });

        await expect(result).rejects.toBeInstanceOf(DocumentParseError);
        await expect(result).rejects.toThrow(/^cannot be parsed \(.+\)$/);
    });

    it('processes texts asked for at once one after another, a failing one not touching the others', async () => {
        expect.assertions(3);

        const results = await Promise.allSettled([parser.parse(NOTE), parser.parse({ ...NOTE, content: null as never }), parser.parse(NOTE)]);

        expect(results.map(({ status }) => status)).toEqual(['fulfilled', 'rejected', 'fulfilled']);
        expect(processes()).toHaveLength(2);
        expect(alive()).toHaveLength(1);
    });

    it('starts a new process when the one it had is gone', async () => {
        expect.assertions(2);

        await parser.scan('text');

        const [first] = processes();
        const gone = new Promise((resolve) => first.once('exit', resolve));

        first.kill('SIGKILL');
        await gone;

        await expect(parser.parse(NOTE)).resolves.toMatchObject({ title: 'Note' });
        expect(processes()).toHaveLength(2);
    });

    it('is unavailable, not failing the text, when the process does not start, and tries again next time', async () => {
        expect.assertions(3);

        const { log } = parser as unknown as { log: ReturnType<Logger['child']> };
        const error = vi.spyOn(log, 'error').mockReturnValue(undefined);

        limits.maxHeapMb = 1;
        await expect(parser.parse(NOTE)).rejects.toBeInstanceOf(ServiceUnavailable);
        expect(error).toHaveBeenCalledExactlyOnceWith(expect.any(String), expect.objectContaining({ event: 'PARSER_START_FAILED' }));

        limits.maxHeapMb = 128;
        await expect(parser.parse(NOTE)).resolves.toMatchObject({ title: 'Note' });
    });

    describe('stopping', () => {
        const REASON = new DOMException('Stopped.', 'AbortError');

        beforeEach(async () => {
            limits.maxHeapMb = 512;
            await parser.scan('text');
        });

        it('ends a running parse with the reason of the abort, and its process', async () => {
            expect.assertions(3);

            const stop = new AbortController();
            const result = parser.parse(input(TestFakes.longDocument(20_000)), stop.signal);

            setTimeout(() => stop.abort(REASON), 300);

            await expect(result).rejects.toBe(REASON);
            expect(alive()).toEqual([]);
            await expect(parser.parse(NOTE)).resolves.toMatchObject({ title: 'Note' });
        });

        it('does not start on a text whose run was already stopped', async () => {
            expect.assertions(2);

            await expect(parser.parse(NOTE, AbortSignal.abort(REASON))).rejects.toBe(REASON);
            expect(alive()).toHaveLength(1);
        });

        it('ends the running and the waiting texts at shutdown, blaming none, and leaves no process', async () => {
            expect.assertions(3);

            const running = parser.parse(input(TestFakes.longDocument(20_000)));
            const waiting = parser.parse(NOTE);
            const both = Promise.allSettled([running, waiting]);

            await wait(300);
            await parser.$onDestroy();

            expect(await both).toEqual([
                { status: 'rejected', reason: expect.any(ServiceUnavailable) },
                { status: 'rejected', reason: expect.any(ServiceUnavailable) }
            ]);
            expect(alive()).toEqual([]);
            await expect(parser.parse(NOTE)).rejects.toBeInstanceOf(ServiceUnavailable);
        });
    });
});
