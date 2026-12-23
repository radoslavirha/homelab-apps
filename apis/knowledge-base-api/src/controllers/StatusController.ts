import { Authenticate } from '@radoslavirha/tsed-auth';
import { Forbidden } from '@tsed/exceptions';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { Description, Get, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { StatusGetHandler } from '../handlers/StatusGetHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { StatusGetResponse } from '../models/StatusGetResponse.js';
import { SwaggerDocs } from '../models/SwaggerDocs.enum.js';

@Description('Index state: indexed revision, last run, counts, embedding progress.')
@Controller('/status')
@Scope(ProviderScope.SINGLETON)
@Docs(SwaggerDocs.API)
@Authenticate(AuthMethod.Idp)
// Any verified caller gets in; what it may do in which knowledge base is KnowledgeBaseAccessService's call.
export class StatusController {
    public constructor(private readonly handler: StatusGetHandler) {}

    @Get('/')
    @Description('Index state of every knowledge base the caller may read.')
    @Returns(200, StatusGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    public get(): Promise<StatusGetResponse> {
        return this.handler.execute();
    }
}
