import { CollectionOf, Description, Enum, Required } from '@tsed/schema';
import { GraphDeadLink } from './GraphDeadLink.js';
import { GraphDocument } from './GraphDocument.js';
import type { GraphKind } from './GraphInput.js';

@Description('A list taken from the knowledge base\'s link graph: `documents` for `orphans` and `hubs`, `dead` for `dead`. The other is empty.')
export class GraphOutput {
    @Description('The `kind` asked for.')
    @Required()
    @Enum('orphans', 'hubs', 'dead')
    public kind: GraphKind;

    @Required()
    @CollectionOf(GraphDocument)
    public documents: GraphDocument[];

    @Required()
    @CollectionOf(GraphDeadLink)
    public dead: GraphDeadLink[];
}
