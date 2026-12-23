import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';

/** What an index run asks a source to list: one of its revisions, by the settings of that revision. */
export interface SourceListing {
    /** As `head` reports it; the cursor of the changes. */
    readonly revision: string;
    readonly settings: KnowledgeBaseSettings;
    /** Cancels the read: the adapter stops between files and aborts the call in flight. */
    readonly signal?: AbortSignal;
}
