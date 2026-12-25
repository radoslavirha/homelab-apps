import { AdditionalProperties, Name, Nullable, Optional, Property } from '@tsed/schema';

/** A link pointing at a document: the document it is written in, and how. */
@AdditionalProperties(false)
export class DocumentBacklinkDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
    /** The document behind the link; null when none is indexed. */
    @Nullable(String) public title: string | null;
    /** Only when asked for; null when no document is behind the link. */
    @Optional() @Nullable(Object) public metadata?: Record<string, unknown> | null;
    @Optional() @Nullable(Object) public computed?: Record<string, unknown> | null;
}
