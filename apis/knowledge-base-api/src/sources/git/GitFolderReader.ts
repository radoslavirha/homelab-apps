import { GitHubTreeEntryTypeDTO } from '../../endpoints/github/dto/GitHubTreeEntryTypeDTO.enum.js';
import type { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import type { GitKnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import type { SourceFolderReader } from '../SourceFolderReader.js';
import type { SourceTreeFile } from '../SourceTreeFile.js';
import type { GitHubRepositoryService } from './GitHubRepositoryService.js';

/**
 * Lists and reads a folder of a git knowledge base at a given commit, through GitHub's git data API:
 * the tree for the paths and blob SHAs, then one blob per file, so binary and large files come whole.
 *
 * Not a DI provider: one per git knowledge base, owned by its `GitSourceAdapter`.
 */
export class GitFolderReader implements SourceFolderReader {
    public constructor(
        private readonly kb: GitKnowledgeBaseConfig,
        private readonly repositories: GitHubRepositoryService,
        private readonly github: GitHubEndpoint
    ) {}

    public async list(folder: string, revision: string, signal?: AbortSignal): Promise<SourceTreeFile[]> {
        const repository = await this.repositories.repository(this.kb);
        const tree = await this.github.getTree(repository, revision, signal);

        if (tree.truncated) {
            throw new Error('GitHub truncated the tree listing; the repository is too large to list in one call.');
        }

        return tree.tree
            .filter((entry) => entry.type === GitHubTreeEntryTypeDTO.Blob && entry.path.startsWith(folder))
            .map((entry) => ({ path: entry.path, version: entry.sha }));
    }

    public async read(file: SourceTreeFile, signal?: AbortSignal): Promise<Buffer> {
        const repository = await this.repositories.repository(this.kb);
        const blob = await this.github.getBlob(repository, file.version, signal);

        return Buffer.from(blob.content, blob.encoding === 'base64' ? 'base64' : 'utf-8');
    }
}
