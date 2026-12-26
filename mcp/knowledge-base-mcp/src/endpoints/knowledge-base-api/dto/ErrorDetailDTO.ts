import { AdditionalProperties, Property } from '@tsed/schema';

/** One entry of an error body's `errors`. */
@AdditionalProperties(false)
export class ErrorDetailDTO {
    @Property() public name?: string;
    @Property() public message?: string;
}
