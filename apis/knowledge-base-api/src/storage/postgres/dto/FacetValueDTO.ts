import { AdditionalProperties, Property } from '@tsed/schema';

/** Documents holding one scalar value under one key of the `metadata` or `computed` column. */
@AdditionalProperties(false)
export class FacetValueDTO {
    /** The column the key is in: `metadata` or `computed`. */
    @Property() public source: string;
    @Property() public key: string;
    /** The value as text, as `jsonb_each_text` renders it. */
    @Property() public value: string;
    @Property() public count: number;
}
