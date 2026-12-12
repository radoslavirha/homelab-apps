import { Authenticate } from '@radoslavirha/tsed-auth';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { Forbidden, ServiceUnavailable } from '@tsed/exceptions';
import { Description, Get, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { KnowledgeBasesGetHandler } from '../handlers/KnowledgeBasesGetHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { KnowledgeBasesGetResponse } from '../models/KnowledgeBasesGetResponse.js';
import { SwaggerDocs } from '../models/SwaggerDocs.enum.js';

@Description('The knowledge bases: which there are, and where each is published.')
@Controller('/knowledge-bases')
@Scope(ProviderScope.SINGLETON)
@Docs(SwaggerDocs.API)
@Authenticate(AuthMethod.Idp)
// Any verified caller gets in; what it may do in which knowledge base is KnowledgeBaseAccessService's call.
export class KnowledgeBasesController {
    public constructor(private readonly handler: KnowledgeBasesGetHandler) {}

    @Get('/')
    @Description('Every knowledge base the caller may read, with the caller\'s level, and the repository and branch its documents are published in.')
    @Returns(200, KnowledgeBasesGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public get(): Promise<KnowledgeBasesGetResponse> {
        return this.handler.execute();
    }
}
