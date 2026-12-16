import { AdditionalProperties, Property } from '@tsed/schema';

/** `GET /skills/file` query parameters. */
@AdditionalProperties(false)
export class SkillFileQueryDTO {
    @Property() public kb: string;
    @Property() public path: string;
}
