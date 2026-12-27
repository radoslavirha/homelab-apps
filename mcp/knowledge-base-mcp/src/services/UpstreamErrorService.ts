import type { CallToolResult } from '@modelcontextprotocol/server';
import { Serializer } from '@radoslavirha/tsed-common';
import { CommonUtils, ObjectUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest, Conflict, Exception, NotFound, NotImplemented } from '@tsed/exceptions';
import { asToolResponse } from '@tsed/platform-mcp';
import { ErrorResponseDTO } from '../endpoints/knowledge-base-api/dto/ErrorResponseDTO.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import { WriteRefusal } from '../models/WriteRefusal.js';

/** What http-provider keeps of the upstream's answer, as the translated error's `origin`. */
interface UpstreamOrigin {
    readonly response?: { readonly status?: number; readonly data?: unknown };
    readonly config?: { readonly url?: string };
}

/** The API is called by path under `baseURL`; an absolute URL is another host, such as the token endpoint. */
const ABSOLUTE_URL = /^[a-z][a-z\d+.-]*:\/\//i;

/** The refusals the API explains in its message, by status. Any other failure is thrown as it is. */
const EXPLAINED: Record<number, new (message: string) => Exception> = {
    [BadRequest.STATUS]: BadRequest,
    [NotFound.STATUS]: NotFound,
    [Conflict.STATUS]: Conflict,
    [NotImplemented.STATUS]: NotImplemented
};

/**
 * What knowledge-base-api answered when a call failed. http-provider reports every upstream
 * error as a `BadGateway` "responded with <status>", which tells an agent nothing it can act on;
 * the status and body it keeps as the error's `origin` do.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class UpstreamErrorService {
    public constructor(private readonly mapper: KnowledgeBaseMapper) {}

    /**
     * The status the API answered with; `undefined` when it did not answer at all, or when the
     * failed request was not a call to it (the token request for this server's own credential).
     */
    public status(error: unknown): number | undefined {
        const origin = UpstreamErrorService.originOf(error);

        if (StringUtils.isString(origin?.config?.url) && ABSOLUTE_URL.test(origin.config.url)) {
            return undefined;
        }

        return origin?.response?.status;
    }

    /**
     * What a tool throws for a failed call: a refusal the API explains (`400`, `404`, `409`, `501`) as the matching
     * exception with the API's own message, which says what to change — never a secret's value. Anything else as it is.
     */
    public explained(error: unknown): unknown {
        const status = this.status(error);
        const type = CommonUtils.isUndefined(status) ? undefined : EXPLAINED[status];

        if (CommonUtils.isUndefined(type)) {
            return error;
        }

        const message = UpstreamErrorService.bodyOf(error)?.message;

        return new type(StringUtils.isNotEmpty(message) ? message : (error as Error).message);
    }

    /**
     * A failed write as its tool answers it.
     *
     * - A `409` carrying the document as it is now: a tool error (`isError`) holding that document
     *   under `current`, so the agent can apply its change to it and retry with its version.
     *   platform-mcp keeps only an exception's message, so this is returned as
     *   a finished result rather than thrown.
     * - Anything else is thrown as {@link explained} gives it.
     */
    public refusal(error: unknown): CallToolResult {
        const explained = this.explained(error);
        const current = UpstreamErrorService.bodyOf(error)?.data?.current;

        if (explained instanceof Conflict && StringUtils.isString(current?.content) && StringUtils.isNotEmpty(current.version)) {
            const refusal = Serializer.serialize(this.mapper.toRefusal(explained.message, current.content, current.version), WriteRefusal) as Record<string, unknown>;

            return asToolResponse(refusal, { isError: true });
        }

        throw explained;
    }

    private static originOf(error: unknown): UpstreamOrigin | undefined {
        return error instanceof Exception ? (error.origin as UpstreamOrigin | undefined) : undefined;
    }

    private static bodyOf(error: unknown): ErrorResponseDTO | undefined {
        const data = UpstreamErrorService.originOf(error)?.response?.data;

        return ObjectUtils.isPlainObject(data) ? Serializer.deserialize(data, ErrorResponseDTO) : undefined;
    }
}
