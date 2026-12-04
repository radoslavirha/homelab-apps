import { Server } from '../Server.js';
import { GitHubEndpoint } from '../endpoints/github/GitHubEndpoint.js';
import { OllamaEndpoint } from '../endpoints/ollama/OllamaEndpoint.js';
import { RunStart } from '../models/RunStart.enum.js';
import { ConfigService } from '../services/ConfigService.js';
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

/** The content root {@link TestServers.writable} gives every knowledge base. */
export const CONTENT_ROOT = 'content/';

/** The mirror root {@link TestServers.writable} gives every knowledge base. */
export const MIRROR_ROOT = 'mirror/';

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
    /** Boots the server on the stubbed embedder and source, with {@link CORPUS} indexed as commit `c1`. */
    public static async indexed(): Promise<IndexedServer> {
        const ollama = new FakeOllamaEndpoint();
        const sources = new FakeSourceAdapterFactory();

        sources.adapter.next = { upserts: CORPUS, deletes: [], cursor: 'c1', complete: true };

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
     * Every knowledge base gets {@link CONTENT_ROOT} and {@link MIRROR_ROOT}, since only a KB with
     * a content root is writable. `imports` adds or replaces further providers (e.g.
     * `UnauthenticatedAuth.provider` for the auth config).
     */
    public static async writable(imports: { token: unknown; use: unknown }[] = []): Promise<WritableServer> {
        const github = new FakeGitHubEndpoint();

        await PlatformTest.bootstrap(Server, {
            imports: [{ token: OllamaEndpoint, use: new FakeOllamaEndpoint() }, { token: GitHubEndpoint, use: github }, ...imports]
        })();

        TestServers.roots({ contentRoot: CONTENT_ROOT, mirrorRoot: MIRROR_ROOT });

        const trigger = vi.spyOn(PlatformTest.get<IndexingLoopService>(IndexingLoopService), 'trigger').mockResolvedValue(RunStart.Started);

        return { request: SuperTest.agent(PlatformTest.callback()), github, trigger };
    }

    /** Sets the roots of every configured knowledge base; `{}` takes them away, leaving it read-only. */
    public static roots(roots: { contentRoot?: string; mirrorRoot?: string }): void {
        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const { config } = configService;

        vi.spyOn(configService, 'config', 'get').mockReturnValue({
            ...config,
            knowledgeBases: config.knowledgeBases.map((kb) => ({ ...kb, git: { ...kb.git, contentRoot: undefined, mirrorRoot: undefined, ...roots } }))
        });
    }
}
