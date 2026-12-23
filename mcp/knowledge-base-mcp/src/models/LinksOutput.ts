import { CollectionOf, Description, Required } from '@tsed/schema';
import { Backlink } from './Backlink.js';
import { ForwardLink } from './ForwardLink.js';

@Description('A document\'s links, both ways.')
export class LinksOutput {
    @Description('The links written in the document, in the order written.')
    @Required()
    @CollectionOf(ForwardLink)
    public forward: ForwardLink[];

    @Description('The links pointing at the document, from any knowledge base.')
    @Required()
    @CollectionOf(Backlink)
    public backlinks: Backlink[];
}
