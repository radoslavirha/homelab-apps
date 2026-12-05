import { Description, MinLength, Required } from '@tsed/schema';

export class DeleteInput {
    @Description('The document id: a document under the knowledge base\'s content root, as `search`, `list` or `read` name it.')
    @Required()
    @MinLength(1)
    public id: string;

    @Description('The version being deleted — from `read`, your last write of it, or a refusal\'s `current`.')
    @Required()
    @MinLength(1)
    public version: string;

    @Description('Why it goes. Kept in the commit message.')
    @Required()
    @MinLength(1)
    public reason: string;
}
