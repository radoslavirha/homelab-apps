import { AdditionalProperties, CollectionOf, Property } from '@tsed/schema';
import { SkillDTO } from './SkillDTO.js';

/** `GET /skills` response. */
@AdditionalProperties(false)
export class SkillsResponseDTO {
    @Property() public kb: string;
    @Property() public revision: string;
    @CollectionOf(SkillDTO) public skills: SkillDTO[];
}
