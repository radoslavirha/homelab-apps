import { AdditionalProperties, Description, Enum, Example, Nullable, Optional, Required } from '@tsed/schema';

/** Why a link's target is not there. */
export type DeadLinkReason = 'missing' | 'unknown-kb' | 'outside-mirror';

@Description('One link written in a document.')
@AdditionalProperties(false)
export class DocumentForwardLink {
    @Description('Link id (`kb.yaml`) of the target\'s knowledge base; null for an external link.')
    @Required()
    @Nullable(String)
    @Example('development')
    public kb: string | null;

    @Description('The target\'s document id (path); null for an external link.')
    @Required()
    @Nullable(String)
    @Example('content/specs/2026-01-07-example/spec.md')
    public id: string | null;

    @Description('The URL of an external link; null for every other.')
    @Required()
    @Nullable(String)
    public url: string | null;

    @Description('The heading after `#`, never checked; an external URL keeps its own.')
    @Required()
    @Nullable(String)
    public anchor: string | null;

    @Description('`body` or `frontmatter:<key>`.')
    @Required()
    @Example('body')
    public origin: string;

    @Description('Whether the target is indexed now; null for an external link, which is never fetched.')
    @Required()
    @Nullable(Boolean)
    public exists: boolean | null;

    @Description('Why the target is not there; null when it is, and for an external link.')
    @Required()
    @Nullable(String)
    @Enum('missing', 'unknown-kb', 'outside-mirror', null)
    public reason: DeadLinkReason | null;

    @Description('Title of the target; null when no indexed document is behind the link, or its knowledge base is not readable by the caller.')
    @Required()
    @Nullable(String)
    public title: string | null;

    @Description('With `include=metadata`: the frontmatter of the target; null as `title` is.')
    @Optional()
    @Nullable(Object)
    public metadata?: Record<string, unknown> | null;

    @Description('With `include=computed`: what the source derived from where the target lives; null as `title` is.')
    @Optional()
    @Nullable(Object)
    public computed?: Record<string, unknown> | null;
}
