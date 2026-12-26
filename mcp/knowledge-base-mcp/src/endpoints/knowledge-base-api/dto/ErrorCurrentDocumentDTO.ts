import { AdditionalProperties, Property } from '@tsed/schema';

/** The document of a refused write as its source holds it now. */
@AdditionalProperties(false)
export class ErrorCurrentDocumentDTO {
    @Property() public content?: string;
    @Property() public version?: string;
}
