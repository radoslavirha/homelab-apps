import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentDependentDTO } from '../storage/postgres/dto/DocumentDependentDTO.js';
import { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';
import { ImpactService } from './ImpactService.js';

describe('ImpactService', () => {
    let service: ImpactService;

    /** `<kb>/<id>` of a document and of those it depends on. */
    const dependent = (name: string, ...dependsOn: string[]): DocumentDependentDTO =>
        CommonUtils.buildModelStrict(DocumentDependentDTO, { ...reference(name), title: name, dependsOn: dependsOn.map(reference) });
    const reference = (name: string): DocumentReferenceDTO => {
        const [kb, externalId] = name.split('/');

        return CommonUtils.buildModelStrict(DocumentReferenceDTO, { kb, externalId });
    };
    const rank = (ids: string[], ...dependents: DocumentDependentDTO[]): [string | null, number][] =>
        service.rank('dev', ids, dependents).map(({ document, distance }) => [document.title, distance]);

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<ImpactService>(ImpactService);
    });
    afterEach(PlatformTest.reset);

    it('counts the steps to a document asked about, the shortest way', () => {
        expect(rank(['a'], dependent('dev/b', 'dev/a'), dependent('dev/c', 'dev/b'), dependent('dev/d', 'dev/c', 'dev/a')))
            .toEqual([['dev/b', 1], ['dev/d', 1], ['dev/c', 2]]);
    });

    it('takes the nearest of several documents asked about', () => {
        expect(rank(['a', 'x'], dependent('dev/b', 'dev/a'), dependent('dev/c', 'dev/b', 'dev/x'))).toEqual([['dev/b', 1], ['dev/c', 1]]);
    });

    it('ends on a cycle, each document once', () => {
        expect(rank(['a'], dependent('dev/b', 'dev/a', 'dev/d'), dependent('dev/c', 'dev/b'), dependent('dev/d', 'dev/c')))
            .toEqual([['dev/b', 1], ['dev/c', 2], ['dev/d', 3]]);
    });

    it('keeps documents with the same path in two knowledge bases apart', () => {
        expect(rank(['a'], dependent('dev/b', 'dev/a'), dependent('home/b', 'dev/b'), dependent('home/c', 'home/b')))
            .toEqual([['dev/b', 1], ['home/b', 2], ['home/c', 3]]);
    });
});
