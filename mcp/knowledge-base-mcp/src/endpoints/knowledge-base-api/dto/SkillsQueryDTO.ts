import { AdditionalProperties, Property } from '@tsed/schema';

/** `GET /skills` query parameters. */
@AdditionalProperties(false)
export class SkillsQueryDTO {
    @Property() public kb: string;
}
