import { AdditionalProperties, Name, Nullable, Optional, Property } from '@tsed/schema';

/** A `document_links` row of one document, with whether its target is indexed now. */
@AdditionalProperties(false)
export class DocumentForwardLinkDTO {
    @Nullable(String) @Name('target_kb') public targetKb: string | null;
    @Property() public target: string;
    @Nullable(String) public url: string | null;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
    @Property() public state: string;
    @Property() @Name('target_exists') public targetExists: boolean;
    /** The document behind the link; null when none is indexed. */
    @Nullable(String) public title: string | null;
    /** Only when asked for; null when no document is behind the link. */
    @Optional() @Nullable(Object) public metadata?: Record<string, unknown> | null;
    @Optional() @Nullable(Object) public computed?: Record<string, unknown> | null;
}
