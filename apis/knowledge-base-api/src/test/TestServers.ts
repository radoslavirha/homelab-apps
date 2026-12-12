import { Server } from '../Server.js';
import { GitHubEndpoint } from '../endpoints/github/GitHubEndpoint.js';
import { OllamaEndpoint } from '../endpoints/ollama/OllamaEndpoint.js';
import { RunStart } from '../models/RunStart.enum.js';
import { IndexingLoopService } from '../services/IndexingLoopService.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import { FakeGitHubEndpoint } from './FakeGitHubEndpoint.js';
import { FakeOllamaEndpoint } from './FakeOllamaEndpoint.js';
import { FakeSourceAdapterFactory } from './FakeSourceAdapterFactory.js';
import { CORPUS } from './corpus.js';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { type MockInstance, vi } from 'vitest';

export interface IndexedServer {
    readonly request: SuperTest.Agent;
    readonly ollama: FakeOllamaEndpoint;
    readonly sources: FakeSourceAdapterFactory;
}

export interface WritableServer {
    readonly request: SuperTest.Agent;
    readonly github: FakeGitHubEndpoint;
    /** `IndexingLoopService.trigger`, stubbed: a write's run is asserted, not run. */
    readonly trigger: MockInstance<IndexingLoopService['trigger']>;
}

/** Boots the server for an integration spec, on stubbed collaborators. */
export class TestServers {
    /**
     * Boots the server on the stubbed embedder and source, with {@link CORPUS} indexed as commit `c1`.
     * `files` (path → content) are what the source holds at `c1` besides the corpus, read by the
     * run: `.ok/config.yml` and its schemas, say.
     */
    public static async indexed(files: Record<string, string> = {}): Promise<IndexedServer> {
        const ollama = new FakeOllamaEndpoint();
        const sources = new FakeSourceAdapterFactory();

        sources.adapter.next = { upserts: CORPUS, deletes: [], cursor: 'c1', complete: true };

        for (const [path, content] of Object.entries(files)) {
            sources.adapter.seed('c1', path, content);
        }

        await PlatformTest.bootstrap(Server, {
            imports: [{ token: OllamaEndpoint, use: ollama }, { token: SourceAdapterFactory, use: sources }]
        })();
        await PlatformTest.get<PostgresService>(PostgresService).query('TRUNCATE documents CASCADE');
        await PlatformTest.get<IndexingLoopService>(IndexingLoopService).run({ knowledgeBases: ['development'], full: true, manual: true });

        return { request: SuperTest.agent(PlatformTest.callback()), ollama, sources };
    }

    /**
     * Boots the server on the real git source, with GitHub replaced at the endpoint boundary by
     * {@link FakeGitHubEndpoint} — so the adapter, its writer and the refusal handling all run.
     * The knowledge base's roots are `config/test.json`'s: `content/` and `mirror/`. `imports`
     * adds or replaces further providers (e.g. `UnauthenticatedAuth.provider` for the auth config).
     */
    public static async writable(imports: { token: unknown; use: unknown }[] = []): Promise<WritableServer> {
        const github = new FakeGitHubEndpoint();

        await PlatformTest.bootstrap(Server, {
            imports: [{ token: OllamaEndpoint, use: new FakeOllamaEndpoint() }, { token: GitHubEndpoint, use: github }, ...imports]
        })();

        const trigger = vi.spyOn(PlatformTest.get<IndexingLoopService>(IndexingLoopService), 'trigger').mockResolvedValue(RunStart.Started);

        return { request: SuperTest.agent(PlatformTest.callback()), github, trigger };
    }
}
