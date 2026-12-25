import { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import type { GitHubContentDTO } from '../../endpoints/github/dto/GitHubContentDTO.js';
import { GitHubContentTypeDTO } from '../../endpoints/github/dto/GitHubContentTypeDTO.enum.js';
import type { GitKnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import type { SourceFile } from '../SourceWriter.js';
import type { GitHubRepositoryService } from './GitHubRepositoryService.js';

/**
 * Reads one file of a git knowledge base as the branch holds it now, or at a given commit, through
 * GitHub's contents API: its text and its blob SHA. Any path in the repository, not only what the
 * roots index.
 *
 * Not a DI provider: one per git knowledge base, owned by its `GitSourceAdapter` and its writer.
 */
export class GitFileReader {
    public constructor(
        private readonly kb: GitKnowledgeBaseConfig,
        private readonly repositories: GitHubRepositoryService,
        private readonly github: GitHubEndpoint
    ) {}

    /**
     * The file on the branch now, or at `commit` when given; `null` when there is none at `path`.
     */
    public async read(path: string, commit?: string, signal?: AbortSignal): Promise<SourceFile | null> {
        const repository = await this.repositories.repository(this.kb);
        let file: GitHubContentDTO;

        try {
            file = await this.github.getContent(repository, path, commit ?? this.kb.git.branch ?? repository.defaultBranch, signal);
        } catch (error) {
            if (GitHubEndpoint.isNotFound(error)) {
                return null;
            }

            throw error;
        }

        if (file.type !== GitHubContentTypeDTO.File || file.encoding !== 'base64') {
            throw new Error(`${path} is not a file the contents API can return whole.`);
        }

        return { content: Buffer.from(file.content, 'base64').toString('utf-8'), version: file.sha };
    }
}
