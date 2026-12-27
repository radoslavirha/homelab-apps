import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentDependentDTO } from '../storage/postgres/dto/DocumentDependentDTO.js';
import { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { ImpactService } from './ImpactService.js';

describe('ImpactService', () => {
    let service: ImpactService;
    let documents: DocumentRepository;

    /** `<kb>/<id>` of a document and of those it depends on. */
    const dependent = (name: string, ...dependsOn: string[]): DocumentDependentDTO =>
        CommonUtils.buildModelStrict(DocumentDependentDTO, { ...reference(name), title: name, dependsOn: dependsOn.map(reference) });
    const reference = (name: string): DocumentReferenceDTO => {
        const [kb, externalId] = name.split('/');

        return CommonUtils.buildModelStrict(DocumentReferenceDTO, { kb, externalId });
    };
    const rank = async (ids: string[], ...dependents: DocumentDependentDTO[]): Promise<[string | null, number][]> => {
        vi.spyOn(documents, 'missing').mockResolvedValue([]);
        vi.spyOn(documents, 'dependents').mockResolvedValue(dependents);

        return (await service.dependents('dev', ids, [], false)).map(({ document, distance }) => [document.title, distance]);
    };

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<ImpactService>(ImpactService);
        documents = PlatformTest.get<DocumentRepository>(DocumentRepository);
    });
    afterEach(PlatformTest.reset);
    afterEach(vi.restoreAllMocks);

    it('counts the steps to a document asked about, the shortest way', async () => {
        expect.assertions(1);

        expect(await rank(['a'], dependent('dev/b', 'dev/a'), dependent('dev/c', 'dev/b'), dependent('dev/d', 'dev/c', 'dev/a')))
            .toEqual([['dev/b', 1], ['dev/d', 1], ['dev/c', 2]]);
    });

    it('takes the nearest of several documents asked about', async () => {
        expect.assertions(1);

        expect(await rank(['a', 'x'], dependent('dev/b', 'dev/a'), dependent('dev/c', 'dev/b', 'dev/x'))).toEqual([['dev/b', 1], ['dev/c', 1]]);
    });

    it('ends on a cycle, each document once', async () => {
        expect.assertions(1);

        expect(await rank(['a'], dependent('dev/b', 'dev/a', 'dev/d'), dependent('dev/c', 'dev/b'), dependent('dev/d', 'dev/c')))
            .toEqual([['dev/b', 1], ['dev/c', 2], ['dev/d', 3]]);
    });

    it('keeps documents with the same path in two knowledge bases apart', async () => {
        expect.assertions(1);

        expect(await rank(['a'], dependent('dev/b', 'dev/a'), dependent('home/b', 'dev/b'), dependent('home/c', 'home/b')))
            .toEqual([['dev/b', 1], ['home/b', 2], ['home/c', 3]]);
    });
});
