import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import type { DocumentDependentDTO } from '../storage/postgres/dto/DocumentDependentDTO.js';
import type { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';
import { DocumentRepository, type KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';

/** A dependent with its distance: the fewest dependencies between it and a document asked about. */
export interface RankedDependent {
    readonly document: DocumentDependentDTO;
    readonly distance: number;
}

/** Finds the documents that depend on others, and how far each is from the ones asked about. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class ImpactService {
    public constructor(private readonly documents: DocumentRepository) {}

    /**
     * Every document that depends on one of `ids` of `kb`, nearest first, from the knowledge bases in
     * `linkIds`. A 404 names the ids that are not indexed.
     */
    public async dependents(
        kb: string,
        ids: readonly string[],
        linkIds: readonly KnowledgeBaseLinkId[],
        withMetadata: boolean
    ): Promise<RankedDependent[]> {
        const missing = await this.documents.missing(kb, ids);

        if (!CommonUtils.isEmpty(missing)) {
            throw new NotFound(`Document not found: ${missing.join(', ')}`);
        }

        return this.rank(kb, ids, await this.documents.dependents(kb, ids, linkIds, withMetadata));
    }

    private rank(kb: string, ids: readonly string[], dependents: readonly DocumentDependentDTO[]): RankedDependent[] {
        const dependentsOf = new Map<string, DocumentDependentDTO[]>();

        for (const document of dependents) {
            for (const target of document.dependsOn) {
                const key = this.key(target);

                dependentsOf.set(key, [...dependentsOf.get(key) ?? [], document]);
            }
        }

        const ranked: RankedDependent[] = [];
        const seen = new Set<string>();
        let level = ids.map((externalId) => this.key({ kb, externalId }));

        for (let distance = 1; !CommonUtils.isEmpty(level); distance++) {
            const next: string[] = [];

            for (const document of level.flatMap((key) => dependentsOf.get(key) ?? [])) {
                const key = this.key(document);

                if (!seen.has(key)) {
                    seen.add(key);
                    next.push(key);
                    ranked.push({ document, distance });
                }
            }

            level = next;
        }

        return ranked;
    }

    private key({ kb, externalId }: DocumentReferenceDTO): string {
        return `${kb}/${externalId}`;
    }
}
