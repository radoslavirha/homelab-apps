import { AdditionalProperties, CollectionOf, Description, Integer, Min, MinLength, Nullable, Optional, Property, Required, Schema } from '@tsed/schema';
import { DocumentReference } from './DocumentReference.js';

@AdditionalProperties(false)
@Description('One document that depends on the ones asked about.')
export class DocumentDependent {
    @Description('Link id of the knowledge base the document is in, as its `conventions` show it.')
    @Required()
    @Property()
    public kb: string;

    @Description('Id (path) of the document.')
    @Required()
    @Property()
    public id: string;

    @Description('Title of the document; null when it has none, or its knowledge base is not readable by the caller.')
    @Required()
    @Nullable(String)
    @MinLength(0)
    public title: string | null;

    @Description('The fewest dependencies between this document and one asked about: 1 when it declares one itself.')
    @Required()
    @Integer()
    @Min(1)
    public distance: number;

    @Description('Why it is listed: the documents it declares a dependency on, those asked about and other dependents only.')
    @Required()
    @CollectionOf(DocumentReference)
    public via: DocumentReference[];

    @Description('Frontmatter of the document, as written; only with `metadata: true`. Null when its knowledge base is not readable by the caller.')
    @Optional()
    @Schema({ type: ['object', 'null'] })
    public metadata?: Record<string, unknown> | null;
}
