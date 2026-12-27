import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { LinkExtractorService } from '../services/LinkExtractorService.js';
import { MarkdownChunkerService } from '../services/MarkdownChunkerService.js';
import { ChunkDTO } from '../storage/postgres/dto/ChunkDTO.js';
import { DocumentDTO } from '../storage/postgres/dto/DocumentDTO.js';
import { DocumentLinkDTO } from '../storage/postgres/dto/DocumentLinkDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';

export class TestSeed {
    /** A `documents` row for the `development` knowledge base (the one `config/test.json` declares). */
    public static documentDTO(externalId: string, overrides: Partial<DocumentDTO> = {}): DocumentDTO {
        return CommonUtils.buildModelStrict(DocumentDTO, {
            kb: 'development',
            externalId,
            title: externalId,
            date: null,
            url: null,
            content: `content of ${externalId}`,
            version: 'c1',
            metadata: {},
            computed: { area: externalId.split('/')[0] },
            ...overrides
        });
    }

    public static chunkDTO(ord: number, heading: string, body: string, hash = `${heading}:${body}`): ChunkDTO {
        return CommonUtils.buildModelStrict(ChunkDTO, { ord, heading, anchor: `x#${ord}`, body, hash });
    }

    /** A link to another document of the same knowledge base, from the body. */
    public static linkDTO(target: string, overrides: Partial<DocumentLinkDTO> = {}): DocumentLinkDTO {
        return CommonUtils.buildModelStrict(DocumentLinkDTO, {
            targetKb: null,
            target,
            url: null,
            anchor: null,
            origin: 'body',
            state: 'internal',
            dependency: false,
            ...overrides
        });
    }

    /** Writes a document with its chunks through the repository and returns the chunk ids by heading. */
    public static async seedDocument(document: DocumentDTO, chunks: ChunkDTO[]): Promise<Record<string, string>> {
        await PlatformTest.get<DocumentRepository>(DocumentRepository).upsert(document, 'english', chunks, [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

        const { rows } = await PlatformTest.get<PostgresService>(PostgresService).query<{ heading: string; id: string }>(
            'SELECT c.heading, c.id FROM chunks c JOIN documents d ON d.id = c.document_id WHERE d.kb = $1 AND d.external_id = $2',
            [document.kb, document.externalId]
        );

        return Object.fromEntries(rows.map((row) => [row.heading, row.id]));
    }

    /** Empties the index, keeping the knowledge base rows the migrator wrote. */
    public static async truncateIndex(): Promise<void> {
        const postgres = PlatformTest.get<PostgresService>(PostgresService);

        await postgres.query('TRUNCATE documents CASCADE');
        await postgres.query(
            `UPDATE knowledge_bases SET cursor = NULL, last_run_started_at = NULL, last_run_finished_at = NULL,
             last_run_outcome = NULL, last_run_error = NULL, last_success_at = NULL`
        );
    }
}
