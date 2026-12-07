import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseSource } from '../models/config/KnowledgeBaseSource.enum.js';
import { GitSourceAdapterBuilder } from './git/GitSourceAdapterBuilder.js';
import type { SourceAdapter } from './SourceAdapter.js';

/**
 * One {@link SourceAdapter} per configured knowledge base. A new source is a new `case` here
 * (one line, to its own builder) and a new member of `KnowledgeBaseConfigSchema` — nothing
 * downstream changes.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class SourceAdapterFactory {
    private readonly adapters = new Map<string, SourceAdapter>();

    public constructor(private readonly git: GitSourceAdapterBuilder) {}

    public get(kb: KnowledgeBaseConfig): SourceAdapter {
        let adapter = this.adapters.get(kb.id);

        if (CommonUtils.isUndefined(adapter)) {
            adapter = this.create(kb);
            this.adapters.set(kb.id, adapter);
        }

        return adapter;
    }

    private create(kb: KnowledgeBaseConfig): SourceAdapter {
        switch (kb.source) {
            case KnowledgeBaseSource.Git:
                return this.git.build(kb);
        }
    }
}
