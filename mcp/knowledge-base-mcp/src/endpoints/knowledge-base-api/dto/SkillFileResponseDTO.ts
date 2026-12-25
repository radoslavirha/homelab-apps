import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** `GET /skills/file` response: a UTF-8 file comes as `text`, any other as base64 `blob`. */
@AdditionalProperties(false)
export class SkillFileResponseDTO {
    @Property() public kb: string;
    @Property() public revision: string;
    @Property() public path: string;
    @Property() public size: number;
    @Property() public digest: string;
    @Nullable(String) public text: string | null;
    @Nullable(String) public blob: string | null;
}
