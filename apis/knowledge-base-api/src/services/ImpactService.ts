import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { DocumentDependentDTO } from '../storage/postgres/dto/DocumentDependentDTO.js';
import type { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';

/** A dependent with its distance: the fewest dependencies between it and a document asked about. */
export interface RankedDependent {
    readonly document: DocumentDependentDTO;
    readonly distance: number;
}

/** Tells how far each dependent is from the documents asked about. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class ImpactService {
    /** `dependents` as `DocumentRepository.dependents` finds them for `ids` of `kb`, nearest first. */
    public rank(kb: string, ids: readonly string[], dependents: readonly DocumentDependentDTO[]): RankedDependent[] {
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
