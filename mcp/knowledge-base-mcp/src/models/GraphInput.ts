import { Description, Enum, Property, Required } from '@tsed/schema';

export type GraphKind = 'orphans' | 'hubs' | 'dead';
export type GraphMode = 'incoming' | 'outgoing' | 'both';

export class GraphInput {
    @Description('`orphans`: documents nothing links to, or that link to nothing (see `mode`). `hubs`: the documents most linked to, most first. `dead`: links whose target is not indexed.')
    @Required()
    @Enum('orphans', 'hubs', 'dead')
    public kind: GraphKind;

    @Description('Only for `orphans`. `incoming`: no document links to it. `outgoing`: it links to no document. `both`, the default: neither.')
    @Enum('incoming', 'outgoing', 'both')
    @Property()
    public mode?: GraphMode;
}
