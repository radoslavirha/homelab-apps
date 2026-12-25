import { injector } from '@tsed/di';
import workerpool from 'workerpool';
import { DocumentParserService } from './services/DocumentParserService.js';

/**
 * Entry point of the process that parses documents, started by `ParserProcessService`.
 *
 * It gets no environment and no telemetry, so it must not import the configuration, the logger,
 * the HTTP platform or anything that connects somewhere. Its memory is limited, and it is ended
 * whenever a document takes too long: it holds no state.
 */
const parser = injector().get<DocumentParserService>(DocumentParserService);

workerpool.worker({
    ping: () => true,
    parse: (input) => parser.parse(input),
    check: (input) => parser.check(input),
    scan: (text) => parser.scan(text)
});
