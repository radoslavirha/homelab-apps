import { Authenticate } from '@radoslavirha/tsed-auth';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { Conflict, Forbidden, NotFound, ServiceUnavailable } from '@tsed/exceptions';
import { QueryParams } from '@tsed/platform-params';
import { Default, Description, Example, Post, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { ReindexPostHandler } from '../handlers/ReindexPostHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { ReindexPostResponse } from '../models/ReindexPostResponse.js';
import { SwaggerDocs } from '../models/SwaggerDocs.enum.js';

@Description('Starts an indexing run now instead of waiting for the next interval.')
@Controller('/reindex')
@Scope(ProviderScope.SINGLETON)
@Docs(SwaggerDocs.API)
@Authenticate(AuthMethod.Idp)
// Any verified caller gets in; what it may do in which knowledge base is KnowledgeBaseAccessService's call.
export class ReindexController {
    public constructor(private readonly handler: ReindexPostHandler) {}

    @Post('/')
    @Description('Starts a run and returns once it has started (202, STARTED), or queues it behind the run in progress in this pod (202, QUEUED). 409 when another pod holds the index lock: nothing was started.')
    @Returns(202, ReindexPostResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(Conflict.STATUS, Conflict)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public reindex(
        @Description('Comma-separated knowledge base ids. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string,

        @Description('Ignore the indexed revision and read everything from the source — the recovery path.')
        @Default(false)
        @QueryParams('full')
        full?: boolean
    ): Promise<ReindexPostResponse> {
        return this.handler.execute(kb, full === true);
    }
}
