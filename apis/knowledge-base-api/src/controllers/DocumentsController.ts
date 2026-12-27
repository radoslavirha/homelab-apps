import { Authenticate } from '@radoslavirha/tsed-auth';
import { Controller, ProviderScope, Scope } from '@tsed/di';
import { BadRequest, Conflict, Forbidden, NotFound, NotImplemented, ServiceUnavailable } from '@tsed/exceptions';
import { BodyParams, HeaderParams, QueryParams } from '@tsed/platform-params';
import { CollectionOf, Delete, Description, Example, Get, Integer, Max, MaxItems, Min, MinItems, MinLength, Pattern, Put, Required, Returns } from '@tsed/schema';
import { Docs } from '@tsed/swagger';
import { DocumentsDeleteHandler } from '../handlers/DocumentsDeleteHandler.js';
import { DocumentsFacetsGetHandler } from '../handlers/DocumentsFacetsGetHandler.js';
import { DocumentsGetHandler } from '../handlers/DocumentsGetHandler.js';
import { DocumentsGraphGetHandler } from '../handlers/DocumentsGraphGetHandler.js';
import { DocumentsImpactGetHandler } from '../handlers/DocumentsImpactGetHandler.js';
import { DocumentsLinksGetHandler } from '../handlers/DocumentsLinksGetHandler.js';
import { DocumentsListGetHandler } from '../handlers/DocumentsListGetHandler.js';
import { DocumentsPutHandler } from '../handlers/DocumentsPutHandler.js';
import { AuthMethod } from '../models/config/AuthMethod.enum.js';
import { DocumentConflict } from '../models/DocumentConflict.js';
import { DocumentsDeleteRequest } from '../models/DocumentsDeleteRequest.js';
import { DocumentsDeleteResponse } from '../models/DocumentsDeleteResponse.js';
import { DocumentsFacetsGetResponse } from '../models/DocumentsFacetsGetResponse.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsGraphGetResponse } from '../models/DocumentsGraphGetResponse.js';
import { DocumentsImpactGetResponse } from '../models/DocumentsImpactGetResponse.js';
import { DocumentsLinksGetResponse } from '../models/DocumentsLinksGetResponse.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import { DocumentsPutRequest } from '../models/DocumentsPutRequest.js';
import { DocumentsPutResponse } from '../models/DocumentsPutResponse.js';
import { KNOWLEDGE_BASE_ID_PATTERN } from '../models/KnowledgeBaseId.js';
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
        private readonly deleteHandler: DocumentsDeleteHandler,
        private readonly linksHandler: DocumentsLinksGetHandler,
        private readonly graphHandler: DocumentsGraphGetHandler,
        private readonly facetsHandler: DocumentsFacetsGetHandler,
        private readonly impactHandler: DocumentsImpactGetHandler
    ) {}

    @Get('/')
    @Description('Returns one whole document. 404 for an id no readable knowledge base holds; 409 when several do and kb is omitted.')
    @Returns(200, DocumentsGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(Conflict.STATUS, Conflict)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public get(
        @Description('Document id (externalId), or a search result\'s anchor.')
        @Required()
        @MinLength(1)
        @Example('content/notes/2026-01-01-configmap-env-restart.md')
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
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public list(
        @Description('Comma-separated knowledge base ids. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string,

        @Description('Comma-separated key:value metadata filters, as in GET /search: a repeated key means "or", different keys "and".')
        @Example('type:spec,status:draft')
        @QueryParams('filter')
        filter?: string,

        @Description('Only documents whose path starts with this, e.g. a folder with its trailing /.')
        @Example('content/specs/')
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

    @Get('/links')
    @Description('A document\'s links both ways: those written in it, each with whether its target is indexed, and those pointing at it from any knowledge base. Each link carries the `title` of the document behind it. 404 for an id the knowledge base does not hold.')
    @Returns(200, DocumentsLinksGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public links(
        @Description('Document id (externalId), without an anchor.')
        @Required()
        @MinLength(1)
        @Example('content/notes/2026-01-01-configmap-env-restart.md')
        @QueryParams('id')
        id: string,

        @Description('Knowledge base id: one, not a list.')
        @Required()
        @Pattern(KNOWLEDGE_BASE_ID_PATTERN)
        @Example('development')
        @QueryParams('kb')
        kb: string,

        @Description('Comma-separated extras. `metadata` (frontmatter) and `computed` (what the source derived from where the document lives) of the document behind each link, null when none is indexed or the caller may not read its knowledge base. Every link carries its `title` without this.')
        @Example('metadata,computed')
        @QueryParams('include')
        include?: string
    ): Promise<DocumentsLinksGetResponse> {
        return this.linksHandler.execute(id, kb, include);
    }

    @Get('/impact')
    @Description('Every document that depends on the given ones, directly or through others, across all knowledge bases: what to check before changing them. Follows only the dependencies that documents declare under the frontmatter keys their knowledge base names in `impact.keys` of its `kb.yaml`, never a mention in the text. An empty list means that no indexed document declares one. 404 naming the ids the knowledge base does not hold; 501 when it does not configure impact.')
    @Returns(200, DocumentsImpactGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(NotImplemented.STATUS, NotImplemented)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public impact(
        @Description('Repeatable: the ids (externalId, without an anchor) of the documents to change.')
        @Required()
        @CollectionOf(String)
        @MinLength(1)
        @MinItems(1)
        @MaxItems(100)
        @Example(['content/rules/order-limit.md'])
        @QueryParams('id')
        ids: string[],

        @Description('Id of the knowledge base that holds them: one, not a list.')
        @Required()
        @Pattern(KNOWLEDGE_BASE_ID_PATTERN)
        @Example('development')
        @QueryParams('kb')
        kb: string,

        @Description('`metadata` adds the frontmatter of each dependent, null when the caller may not read its knowledge base.')
        @Example('metadata')
        @QueryParams('include')
        include?: string
    ): Promise<DocumentsImpactGetResponse> {
        return this.impactHandler.execute(kb, ids, include);
    }

    @Get('/graph')
    @Description('The links between documents as a graph `{ nodes, links, orphans, hubs }`, for a tool that draws or analyses it. Holds the knowledge bases the caller reads; a link to or from one it may not read shows as one opaque `hidden` node for that knowledge base. A link whose target is not indexed shows a `missing` node with its `reason`. With `include=external` each URL the documents link to is an `external` node.')
    @Returns(200, DocumentsGraphGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public graph(
        @Description('Comma-separated knowledge base ids. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string,

        @Description('Comma-separated extras. `metadata` (frontmatter) and `computed` (what the source derived from where the document lives) are on every document node; `external` adds one node per URL the documents link to, and the links to it, which change no document\'s degrees, `orphans` or `hubs`.')
        @Example('metadata,computed,external')
        @QueryParams('include')
        include?: string,

        @Description('A node id (`kb:<link id>/<path>`): only the documents within `depth` links of it, links followed both ways across the readable knowledge bases. 404 when that document is not readable or not indexed.')
        @Example('kb:development/content/specs/a/spec.md')
        @QueryParams('around')
        around?: string,

        @Description('How many links away from `around` to go. Default 2. Without `around` it does nothing.')
        @Integer()
        @Min(1)
        @Max(3)
        @QueryParams('depth')
        depth?: number,

        @Description('Repeatable `<source>.<key>:<value>`: only the documents whose `metadata` or `computed` field `key` is `value`, compared as text. The same key repeated means "any of", different keys "all of". With `around` that node stays whatever it holds. A link to a document the filter removes is dropped. 400 for an entry that is not of that form or has another source.')
        @Example('metadata.type:spec')
        @CollectionOf(String)
        @QueryParams('filter')
        filter?: string[]
    ): Promise<DocumentsGraphGetResponse> {
        return this.graphHandler.execute(kb, include, around, depth, filter);
    }

    @Get('/facets')
    @Description('The keys of the documents\' `metadata` and `computed` fields, each with how many distinct values it has and, when that is within `facets.maxDistinctValues`, the values with their document counts. Holds the knowledge bases the caller reads, the scope of the graph.')
    @Returns(200, DocumentsFacetsGetResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public facets(
        @Description('Comma-separated knowledge base ids. Default: every knowledge base the caller may read.')
        @Example('development')
        @QueryParams('kb')
        kb?: string
    ): Promise<DocumentsFacetsGetResponse> {
        return this.facetsHandler.execute(kb);
    }

    @Put('/')
    @Description('Creates (no version) or rewrites (version) a whole document, one commit, then starts an indexing run. Any .md path under the knowledge base\'s content root, at any depth. 409 when the document changed since version, or a create finds it existing — the document as the source holds it now in data.current; 404 when a rewrite finds it gone. 400 for a path outside the content root, under the mirror root, with a .. segment or not .md, a frontmatter that is not a YAML mapping or repeats a key, anything that looks like a secret, or a document that takes too long or needs too much memory to parse. 501 when the source cannot be written.')
    @Returns(200, DocumentsPutResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(DocumentConflict.STATUS, DocumentConflict)
    @Returns(NotImplemented.STATUS, NotImplemented)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public put(
        @Description('The username of the person the document is written for: the commit\'s On-behalf-of trailer. A service must send it; a person leaves it out and writes as themselves.')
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
    @Description('Deletes a document at version, one commit with the reason in it, then starts an indexing run: any .md path under the content root. 409 when it changed since version, the document as the source holds it now in data.current; 404 when it is gone. 400 for the mirror root or any path outside the content root. 501 when the source cannot be written.')
    @Returns(200, DocumentsDeleteResponse)
    @Returns(Forbidden.STATUS, Forbidden)
    @Returns(BadRequest.STATUS, BadRequest)
    @Returns(NotFound.STATUS, NotFound)
    @Returns(DocumentConflict.STATUS, DocumentConflict)
    @Returns(NotImplemented.STATUS, NotImplemented)
    @Returns(ServiceUnavailable.STATUS, ServiceUnavailable)
    public delete(
        @Description('The username of the person the delete is for: the commit\'s On-behalf-of trailer. A service must send it; a person leaves it out and writes as themselves.')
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
