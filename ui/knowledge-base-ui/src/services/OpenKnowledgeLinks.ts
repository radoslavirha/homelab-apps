import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';
import type { KnowledgeBaseGit } from '../model/KnowledgeBaseGit.js';

/**
 * Where a document node opens: OpenKnowledge, through its share route or, with a local clone of
 * the knowledge base, its open route, and GitHub. Only a document of a `GIT` knowledge base has
 * them. Each method returns `undefined` when the node or its knowledge base lacks what the link needs.
 */
export class OpenKnowledgeLinks {
    /** The local route when a local folder is set and the file is under the content root, else the share route. */
    public open(knowledgeBase: KnowledgeBase | undefined, node: GraphNode, folder?: string): string | undefined {
        return (folder === undefined ? undefined : this.local(folder, knowledgeBase, node))
            ?? this.share(knowledgeBase, node);
    }

    /** `openknowledge://share?url=<GitHub blob URL>`. */
    public share(knowledgeBase: KnowledgeBase | undefined, node: GraphNode): string | undefined {
        const github = this.github(knowledgeBase, node);
        return github === undefined ? undefined : `openknowledge://share?url=${encodeURIComponent(github)}`;
    }

    /** `openknowledge://open?project=<folder>&doc=<path under the content root, without .md>`. */
    public local(folder: string, knowledgeBase: KnowledgeBase | undefined, node: GraphNode): string | undefined {
        const file = this.file(knowledgeBase, node);
        if (file === undefined || folder.trim().length === 0) {
            return undefined;
        }
        const root = this.contentRoot(file.git.contentRoot);
        if (root.length > 0 && !file.path.startsWith(`${root}/`)) {
            return undefined;
        }
        const doc = file.path.slice(root.length > 0 ? root.length + 1 : 0).replace(/\.md$/, '');
        return `openknowledge://open?project=${encodeURIComponent(folder.trim())}&doc=${encodeURIComponent(doc)}`;
    }

    /** `<webUrl>/blob/<branch>/<path>`. */
    public github(knowledgeBase: KnowledgeBase | undefined, node: GraphNode): string | undefined {
        const file = this.file(knowledgeBase, node);
        if (file === undefined) {
            return undefined;
        }
        const webUrl = file.git.webUrl.replace(/\/+$/, '');
        return `${webUrl}/blob/${this.encodePath(file.git.branch)}/${this.encodePath(file.path)}`;
    }

    /**
     * The repository and the file of a document node. Only a `GIT` source has them, and there the
     * document id is the file's path in the repository.
     */
    private file(knowledgeBase: KnowledgeBase | undefined, node: GraphNode): { git: KnowledgeBaseGit; path: string } | undefined {
        if (knowledgeBase === undefined || knowledgeBase.source !== 'GIT' || knowledgeBase.git === undefined
            || node.kind !== 'doc' || node.docId === undefined) {
            return undefined;
        }
        return { git: knowledgeBase.git, path: node.docId };
    }

    /** `content/`, `./content` and `content` are the same root; unset, `.` and `/` are the repository root. */
    private contentRoot(contentRoot: string | undefined): string {
        return (contentRoot ?? '').replace(/^\.?\/+/, '').replace(/\/+$/, '').replace(/^\.$/, '');
    }

    private encodePath(path: string): string {
        return path.split('/').map(segment => encodeURIComponent(segment)).join('/');
    }
}
