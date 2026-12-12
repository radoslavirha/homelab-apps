import { AdditionalProperties, Description, Enum, Example, Nullable, Optional, Property, Required } from '@tsed/schema';
import type { DeadLinkReason } from './DocumentForwardLink.js';

/** What a node stands for. */
export type GraphNodeKind = 'doc' | 'missing' | 'hidden' | 'external';

@Description('One node of the link graph: an indexed document, a link target that is not there, a knowledge base the caller may not read, or a URL documents link to.')
@AdditionalProperties(false)
export class GraphNode {
    @Description('`kb:<link id>/<document id>`; for a hidden knowledge base `kb:<link id>`; for an external node the URL as written.')
    @Required()
    @Example('kb:development/content/specs/a/spec.md')
    public id: string;

    @Description('`doc`: an indexed document. `missing`: a link target that is not indexed (see `reason`). `hidden`: one knowledge base the caller may not read, with nothing else of it. `external`: a URL, only with `include=external`.')
    @Required()
    @Enum('doc', 'missing', 'hidden', 'external')
    public kind: GraphNodeKind;

    @Description('Link id (`kb.yaml`) of the knowledge base. Not on an external node.')
    @Optional()
    @Property(String)
    @Example('development')
    public kb?: string;

    @Description('The document\'s id (path) in its knowledge base. Not on a hidden or external node.')
    @Optional()
    @Property(String)
    public docId?: string;

    @Description('Only on a `doc` node.')
    @Optional()
    @Nullable(String)
    public title?: string | null;

    @Description('The frontmatter `type`, null when it has none. Only on a `doc` node.')
    @Optional()
    @Nullable(String)
    public type?: string | null;

    @Description('The computed `area`, null when it has none. Only on a `doc` node.')
    @Optional()
    @Nullable(String)
    public area?: string | null;

    @Description('Distinct nodes linking to it. Only on a `doc` or `external` node.')
    @Optional()
    @Property(Number)
    public in?: number;

    @Description('Distinct nodes it links to, URLs not counted. Only on a `doc` node.')
    @Optional()
    @Property(Number)
    public out?: number;

    @Description('Links in it to an external URL. Only on a `doc` node.')
    @Optional()
    @Property(Number)
    public external?: number;

    @Description('Why a `missing` node is not there.')
    @Optional()
    @Enum('missing', 'unknown-kb', 'outside-mirror')
    public reason?: DeadLinkReason;

    @Description('With `include=metadata`: what the document says about itself (frontmatter).')
    @Optional()
    @Property(Object)
    public metadata?: Record<string, unknown>;

    @Description('With `include=metadata`: what the source derived from where the document lives.')
    @Optional()
    @Property(Object)
    public computed?: Record<string, unknown>;

    @Description('With `include=snippet`: the frontmatter `description`, else the first ~200 characters of the body after the title.')
    @Optional()
    @Property(String)
    public snippet?: string;
}
