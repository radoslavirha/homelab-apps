import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { ServiceUnavailable } from '@tsed/exceptions';
import workerpool, { type Pool } from 'workerpool';
import { ConfigService } from './ConfigService.js';
import { DocumentParseError } from './DocumentParseError.js';
import type { DocumentCheck, DocumentParserInput, DocumentParserService, ParsedDocument } from './DocumentParserService.js';
import type { SecretFinding } from './SecretScanService.js';

type ParserMethod = 'parse' | 'check' | 'scan';

/** What each method of the parser answers, its promise settled. */
type ParserResults = { readonly [M in ParserMethod]: Awaited<ReturnType<DocumentParserService[M]>> };

/** What the process printed, as `emitStdStreams` reports it. */
interface ProcessOutput {
    readonly stderr?: string;
}

/** Longest start of the process. Not a document's time: on a busy node a start takes seconds. */
const START_TIMEOUT_MS = 30_000;

/** Time the process has to end by itself, before it is killed. A busy one never does. */
const TERMINATE_TIMEOUT_MS = 100;

/** Longest wait for a killed process to be gone, so that two never need memory at once. */
const DISCARD_TIMEOUT_MS = 2_000;

/** `.ts` under the development loader and in tests, `.js` in the build. */
const EXTENSION = extname(fileURLToPath(import.meta.url));

/**
 * Runs `DocumentParserService` in a child process with a time limit and a heap limit, so that the
 * server answers meanwhile. The process gets an empty environment, starts on first use and stays;
 * after a failure the next text gets a new one.
 *
 * Texts are processed one at a time, in the order they came. `workerpool` could queue them, but
 * its pool stays busy forever when a process ends by itself right after a timeout or an abort,
 * so a pool is used for one text at a time and dropped after any failure.
 *
 * A text that fails throws `DocumentParseError`. A process that does not start is not the text's
 * fault: it throws `ServiceUnavailable`, and what asked is worth a retry.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class ParserProcessService {
    private pool: Pool | undefined;
    private queue: Promise<unknown> = Promise.resolve();
    private readonly stop = new AbortController();
    private readonly log: BaseLogger;

    public constructor(
        private readonly configService: ConfigService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('PARSER');
    }

    /** Ends what is running and what waits, neither of them the text's fault, then the process. */
    public async $onDestroy(): Promise<void> {
        this.stop.abort(new ServiceUnavailable('The pod is shutting down.'));
        await this.enqueue(() => this.discard());
    }

    /** The title, chunks and links of a document to index. */
    public parse(input: DocumentParserInput, signal?: AbortSignal): Promise<ParsedDocument> {
        return this.run('parse', input, signal);
    }

    /** Whether a document to be written holds a secret, and its title. */
    public check(input: DocumentParserInput): Promise<DocumentCheck> {
        return this.run('check', input);
    }

    /** The first secret in a text that is not a document, such as a commit message. */
    public scan(text: string): Promise<SecretFinding | null> {
        return this.run('scan', text);
    }

    private run<M extends ParserMethod>(
        method: M,
        input: Parameters<DocumentParserService[M]>[0],
        signal?: AbortSignal
    ): Promise<ParserResults[M]> {
        const signals = AbortSignal.any(CommonUtils.isUndefined(signal) ? [this.stop.signal] : [this.stop.signal, signal]);

        return this.enqueue(async () => {
            const pool = await this.started(signals);
            const { timeoutMs } = this.configService.config.parser;

            try {
                return await ParserProcessService.exec<ParserResults[M]>(pool, method, [input], timeoutMs, signals);
            } catch (error) {
                await this.discard();
                signals.throwIfAborted();
                throw new DocumentParseError(ParserProcessService.reason(error, timeoutMs), { cause: error });
            }
        });
    }

    /** Runs `task` after everything enqueued before it, whether that succeeded or not. */
    private enqueue<T>(task: () => Promise<T>): Promise<T> {
        const result = this.queue.then(task);

        this.queue = result.catch(() => undefined);

        return result;
    }

    /** A pool whose process answers: the one there is, unless its process has died, else a new one. */
    private async started(signal: AbortSignal): Promise<Pool> {
        signal.throwIfAborted();

        if (CommonUtils.notUndefined(this.pool)) {
            try {
                await ParserProcessService.exec(this.pool, 'ping', [], START_TIMEOUT_MS, signal);

                return this.pool;
            } catch {
                await this.discard();
                signal.throwIfAborted();
            }
        }

        let stderr = '';

        this.pool = this.create();

        try {
            await ParserProcessService.exec(this.pool, 'ping', [], START_TIMEOUT_MS, signal, (output) => {
                stderr += output.stderr ?? '';
            });

            return this.pool;
        } catch (error) {
            await this.discard();
            signal.throwIfAborted();
            this.log.error('The process that parses documents did not start.', {
                event: 'PARSER_START_FAILED',
                error: ParserProcessService.messageOf(error),
                stderr
            });
            throw new ServiceUnavailable('Documents cannot be processed right now: the process that parses them did not start.');
        }
    }

    private create(): Pool {
        const { maxHeapMb } = this.configService.config.parser;
        const development = EXTENSION === '.ts';

        return workerpool.pool(fileURLToPath(new URL(`../parserProcess${EXTENSION}`, import.meta.url)), {
            workerType: 'process',
            maxWorkers: 1,
            workerTerminateTimeout: TERMINATE_TIMEOUT_MS,
            // Kept off the server's own output: V8 prints a page of text when the heap is full.
            emitStdStreams: true,
            forkOpts: {
                execArgv: [`--max-old-space-size=${maxHeapMb}`, ...development ? ['--import', '@swc-node/register/esm-register'] : []],
                env: development ? { SWCRC: 'true' } : {}
            }
        });
    }

    /** Ends the process and waits until it is gone. */
    private async discard(): Promise<void> {
        const { pool } = this;

        this.pool = undefined;

        try {
            await pool?.terminate(true, DISCARD_TIMEOUT_MS);
        } catch {
            // It ended by itself, which the pool reports as an error or not at all.
        }
    }

    private static async exec<T>(
        pool: Pool,
        method: ParserMethod | 'ping',
        params: unknown[],
        timeoutMs: number,
        signal: AbortSignal,
        // Never left out: with `emitStdStreams` the pool calls it unchecked, outside any promise.
        on: (output: ProcessOutput) => void = () => undefined
    ): Promise<T> {
        const task = pool.exec(method, params, { on }).timeout(timeoutMs);
        const cancel = (): void => {
            task.cancel();
        };

        signal.addEventListener('abort', cancel, { once: true });

        try {
            return await task as T;
        } finally {
            signal.removeEventListener('abort', cancel);
        }
    }

    private static reason(error: unknown, timeoutMs: number): string {
        if (error instanceof workerpool.Promise.TimeoutError) {
            return `takes longer than ${timeoutMs / 1000} s to process`;
        }

        if (error instanceof workerpool.TerminateError) {
            return 'needs more memory to process than is allowed';
        }

        return `cannot be parsed (${ParserProcessService.messageOf(error)})`;
    }

    private static messageOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }
}
