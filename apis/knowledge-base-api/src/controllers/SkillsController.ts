import { Authenticate } from '@radoslavirha/tsed-auth';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { BadRequest, Forbidden, InternalServerError, NotFound, NotImplemented, ServiceUnavailable } from '@tsed/exceptions';
import { QueryParams } from '@tsed/platform-params';
import { Description, Example, Get, Pattern, Required, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { SkillsFileGetHandler } from '../handlers/SkillsFileGetHandler.js';
import { SkillsGetHandler } from '../handlers/SkillsGetHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { KNOWLEDGE_BASE_ID_PATTERN } from '../models/KnowledgeBaseId.js';
import { SkillsFileGetResponse } from '../models/SkillsFileGetResponse.js';
import { SkillsGetResponse } from '../models/SkillsGetResponse.js';
import { SwaggerDocs } from '../models/SwaggerDocs.enum.js';

@Description('The skills a knowledge base holds — folders with a SKILL.md, as the Agent Skills specification defines them — so an agent learns how to work with it.')
@Controller('/skills')
@Scope(ProviderScope.SINGLETON)
@Docs(SwaggerDocs.API)
@Authenticate(AuthMethod.Idp)
// Any verified caller gets in; what it may do in which knowledge base is KnowledgeBaseAccessService's call.
export class SkillsController {
    public constructor(
        private readonly listHandler: SkillsGetHandler,
        private readonly fileHandler: SkillsFileGetHandler
    ) {}

    @Get('/')
    @Description('Returns every skill in the folder the knowledge base names in skillsPath, with the list of each one\'s files, at the indexed revision. An empty list when it names none; 404 for a knowledge base the caller cannot read; 501 when the source cannot read folders.')
    @Returns(200, SkillsGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(InternalServerError.STATUS, InternalServerError)
    @Returns(NotImplemented.STATUS, NotImplemented)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public get(
        @Description('Knowledge base id: one, not a list.')
        @Required()
        @Pattern(KNOWLEDGE_BASE_ID_PATTERN)
        @Example('development')
        @QueryParams('kb')
        kb: string
    ): Promise<SkillsGetResponse> {
        return this.listHandler.execute(kb);
    }

    @Get('/file')
    @Description('Returns one file of a skill, by a path GET /skills lists. 404 for any other path and for a knowledge base the caller cannot read.')
    @Returns(200, SkillsFileGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(InternalServerError.STATUS, InternalServerError)
    @Returns(NotImplemented.STATUS, NotImplemented)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public getFile(
        @Description('Knowledge base id: one, not a list.')
        @Required()
        @Pattern(KNOWLEDGE_BASE_ID_PATTERN)
        @Example('development')
        @QueryParams('kb')
        kb: string,
        @Description('The file\'s path as GET /skills lists it.')
        @Required()
        @Example('writing-specs/SKILL.md')
        @QueryParams('path')
        path: string
    ): Promise<SkillsFileGetResponse> {
        return this.fileHandler.execute(kb, path);
    }
}
