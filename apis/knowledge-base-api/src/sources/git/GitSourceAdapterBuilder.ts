import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import type { GitKnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import { ConfigService } from '../../services/ConfigService.js';
import { GitDocumentParser } from './GitDocumentParser.js';
import { GitHubRepositoryService } from './GitHubRepositoryService.js';
import { GitSourceAdapter } from './GitSourceAdapter.js';

/**
 * Builds the {@link GitSourceAdapter} of one git knowledge base. It owns what the adapter needs —
 * the GitHub services, the parser, a logger child for the source — so `SourceAdapterFactory`
 * knows no git class beyond this one.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class GitSourceAdapterBuilder {
    private readonly log: BaseLogger;

    public constructor(
        private readonly configService: ConfigService,
        private readonly repositories: GitHubRepositoryService,
        private readonly github: GitHubEndpoint,
        private readonly parser: GitDocumentParser,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('GIT_SOURCE');
    }

    public build(kb: GitKnowledgeBaseConfig): GitSourceAdapter {
        return new GitSourceAdapter(
            kb,
            this.repositories,
            this.github,
            this.parser,
            this.configService.config.indexer.fetchConcurrency,
            this.log
        );
    }
}
