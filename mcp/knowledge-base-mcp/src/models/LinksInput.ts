import { Description, MinLength, Required } from '@tsed/schema';

export class LinksInput {
    @Description('The document id (its path, without a `#section`), as a search hit or a `list` entry gave it.')
    @Required()
    @MinLength(1)
    public id: string;
}
