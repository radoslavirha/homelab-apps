import { Authenticate } from '@radoslavirha/tsed-auth';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { BadRequest, Conflict, Forbidden, NotFound, NotImplemented } from '@tsed/exceptions';
import { BodyParams, HeaderParams, QueryParams } from '@tsed/platform-params';
import { Delete, Description, Example, Get, Max, Min, MinLength, Pattern, Put, Required, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { DocumentsDeleteHandler } from '../handlers/DocumentsDeleteHandler.js';
import { DocumentsGetHandler } from '../handlers/DocumentsGetHandler.js';
import { DocumentsListGetHandler } from '../handlers/DocumentsListGetHandler.js';
import { DocumentsPutHandler } from '../handlers/DocumentsPutHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { DocumentsDeleteRequest } from '../models/DocumentsDeleteRequest.js';
import { DocumentsDeleteResponse } from '../models/DocumentsDeleteResponse.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import { DocumentsPutRequest } from '../models/DocumentsPutRequest.js';
import { DocumentsPutResponse } from '../models/DocumentsPutResponse.js';
import { ON_BEHALF_OF_HEADER, ON_BEHALF_OF_PATTERN } from '../models/OnBehalfOf.js';
import { SwaggerDocs } from '../models/SwaggerDocs.enum.js';

@Description('Whole documents: read as indexed; written to the knowledge base\'s source, one commit per write.')
@Controller('/documents')
@Scope(ProviderScope.SINGLETON)
@Docs(SwaggerDocs.API)
@Authenticate(AuthMethod.Idp)
// Any verified caller gets in; what it may do in which knowledge base is KnowledgeBaseAccessService's call.
export class DocumentsController {
    public constructor(
        private readonly getHandler: DocumentsGetHandler,
        private readonly listHandler: DocumentsListGetHandler,
        private readonly putHandler: DocumentsPutHandler,
        private readonly deleteHandler: DocumentsDeleteHandler
    ) {}

    @Get('/')
    @Description('Returns one whole document. 404 for an id no readable knowledge base holds; 409 when several do and kb is omitted.')
    @Returns(200, DocumentsGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(Conflict.STATUS, Conflict)
    public get(
        @Description('Document id (externalId), or a search result\'s anchor.')
        @Required()
        @MinLength(1)
        @Example('raw/2026-01-01-configmap-env-restart.md')
        @QueryParams('id')
        id: string,

        @Description('Knowledge base id. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string
    ): Promise<DocumentsGetResponse> {
        return this.getHandler.execute(id, kb);
    }

    @Get('/list')
    @Description('Lists documents without their content, every match across the pages, ordered by knowledge base and path — unlike search, which ranks and cuts off. Plain SQL over the index, no embedding.')
    @Returns(200, DocumentsListGetResponse)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    public list(
        @Description('Comma-separated knowledge base ids. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string,

        @Description('Comma-separated key:value metadata filters, as in GET /search: a repeated key means "or", different keys "and".')
        @Example('area:work,status:draft')
        @QueryParams('filter')
        filter?: string,

        @Description('Only documents whose path starts with this, e.g. a folder with its trailing /.')
        @Example('work/')
        @QueryParams('prefix')
        prefix?: string,

        @Description('nextCursor of the previous page. Omit for the first page.')
        @QueryParams('cursor')
        cursor?: string,

        @Description('Documents per page. Default 100.')
        @Min(1)
        @Max(500)
        @QueryParams('limit')
        limit?: number
    ): Promise<DocumentsListGetResponse> {
        return this.listHandler.execute({ kb, filter, prefix, cursor, limit });
    }

    @Put('/')
    @Description('Creates (no version) or rewrites (version) a whole document, one commit, then starts an indexing run. A knowledge base with a content root takes any .md path under it, at any depth; one without takes a work/ spec or plan. 409 when the document changed since version, or a create finds it existing — the current document in errors (name CURRENT: content, version); 404 when a rewrite finds it gone. 400 for a path the knowledge base does not let be written (outside the content root, under the mirror root, with a .. segment, not .md; without a content root: outside work/), a frontmatter that is not a YAML mapping or repeats a key, a spec or plan that breaks its rules, or anything that looks like a secret. 501 when the source cannot be written.')
    @Returns(200, DocumentsPutResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(Conflict.STATUS, Conflict)
    @Returns(NotImplemented.STATUS, NotImplemented)
    public put(
        @Description('The username of the person the document is written for: the commit\'s On-behalf-of trailer.')
        @Required()
        @Pattern(ON_BEHALF_OF_PATTERN)
        @Example('akadmin')
        @HeaderParams(ON_BEHALF_OF_HEADER)
        onBehalfOf: string | undefined,

        @Required()
        @BodyParams()
        request: DocumentsPutRequest
    ): Promise<DocumentsPutResponse> {
        return this.putHandler.execute(request, onBehalfOf);
    }

    @Delete('/')
    @Description('Deletes a document at version, one commit with the reason in it, then starts an indexing run: any .md path under the content root, or, in a knowledge base without one, a raw/ note or a work/ document. 409 when it changed since version, the current document in errors (name CURRENT: content, version); 404 when it is gone. 400 for the mirror root, mirror/ or any other path. 501 when the source cannot be written.')
    @Returns(200, DocumentsDeleteResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(Conflict.STATUS, Conflict)
    @Returns(NotImplemented.STATUS, NotImplemented)
    public delete(
        @Description('The username of the person the delete is for: the commit\'s On-behalf-of trailer.')
        @Required()
        @Pattern(ON_BEHALF_OF_PATTERN)
        @Example('akadmin')
        @HeaderParams(ON_BEHALF_OF_HEADER)
        onBehalfOf: string | undefined,

        @Required()
        @BodyParams()
        request: DocumentsDeleteRequest
    ): Promise<DocumentsDeleteResponse> {
        return this.deleteHandler.execute(request, onBehalfOf);
    }
}
