import { AdditionalProperties, CollectionOf, Description, Example, Required } from '@tsed/schema';
import { SkillSummary } from './SkillSummary.js';

@Description('The skills a knowledge base holds, read from its source at the indexed revision. Empty when it names no skills folder.')
@AdditionalProperties(false)
export class SkillsGetResponse {
    @Required()
    @Example('development')
    public kb: string;

    @Description('The source revision they were read at (for git, the commit SHA).')
    @Required()
    public revision: string;

    @Required()
    @CollectionOf(SkillSummary)
    public skills: SkillSummary[];
}
