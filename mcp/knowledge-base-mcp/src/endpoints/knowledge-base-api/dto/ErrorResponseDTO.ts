import { AdditionalProperties, CollectionOf, Property } from '@tsed/schema';
import { ErrorDataDTO } from './ErrorDataDTO.js';
import { ErrorDetailDTO } from './ErrorDetailDTO.js';

/** The body of any error the API answers: Ts.ED's exception shape, and `data` where an error has more to say. */
@AdditionalProperties(false)
export class ErrorResponseDTO {
    @Property() public name?: string;
    @Property() public message?: string;
    @Property() public status?: number;
    @CollectionOf(ErrorDetailDTO) public errors?: ErrorDetailDTO[];
    @Property() public data?: ErrorDataDTO;
}
