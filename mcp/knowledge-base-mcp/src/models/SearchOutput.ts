import { CollectionOf, Description, Optional, Required } from '@tsed/schema';
import { SearchHit } from './SearchHit.js';

@Description('What the search found.')
export class SearchOutput {
    @Description('Matching sections, best first.')
    @Required()
    @CollectionOf(SearchHit)
    public hits: SearchHit[];

    @Description('The best documents of the kinds this knowledge base always shows, best first, each with its best section and none of them in `hits`: look at them as well. Empty when there is none beyond `hits`; absent when it was not looked for, because you sent a `filter` or because this knowledge base has no such kinds.')
    @Optional()
    @CollectionOf(SearchHit)
    public reserved?: SearchHit[];
}
