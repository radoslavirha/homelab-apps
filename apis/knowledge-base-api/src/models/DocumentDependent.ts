import { AdditionalProperties, CollectionOf, Description, Example, Integer, Min, Nullable, Optional, Required } from '@tsed/schema';
import { DocumentReference } from './DocumentReference.js';

@Description('One document that depends on the ones asked about.')
@AdditionalProperties(false)
export class DocumentDependent {
    @Description('Link id (`kb.yaml`) of the knowledge base the document is in.')
    @Required()
    @Example('business')
    public kb: string;

    @Description('Id (path) of the document.')
    @Required()
    @Example('content/processes/checkout.md')
    public id: string;

    @Description('Title of the document; null when it has none, or its knowledge base is not readable by the caller.')
    @Required()
    @Nullable(String)
    public title: string | null;

    @Description('The fewest dependencies between this document and one asked about: 1 when it declares one itself.')
    @Required()
    @Integer()
    @Min(1)
    @Example(1)
    public distance: number;

    @Description('The documents this one declares a dependency on, those asked about and other dependents only.')
    @Required()
    @CollectionOf(DocumentReference)
    public via: DocumentReference[];

    @Description('With `include=metadata`: the frontmatter of the document; null when its knowledge base is not readable by the caller.')
    @Optional()
    @Nullable(Object)
    public metadata?: Record<string, unknown> | null;
}
