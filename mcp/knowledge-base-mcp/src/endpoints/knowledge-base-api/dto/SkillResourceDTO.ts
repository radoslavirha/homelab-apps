import { AdditionalProperties, Property } from '@tsed/schema';

/** One file of a skill; `path` starts with the skill's folder. */
@AdditionalProperties(false)
export class SkillResourceDTO {
    @Property() public path: string;
    @Property() public size: number;
    /** `sha256:` and the hex digest of the file's bytes. */
    @Property() public digest: string;
}
