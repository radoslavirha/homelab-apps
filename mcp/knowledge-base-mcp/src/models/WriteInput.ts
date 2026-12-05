import { Description, MinLength, Property, Required } from '@tsed/schema';

export class WriteInput {
    @Description('The document id: a `.md` path under the knowledge base\'s content root, at any depth (`<folder>/<sub>/<name>.md`). Missing folders are created. Where documents go is the knowledge base\'s convention: see `conventions`.')
    @Required()
    @MinLength(1)
    public id: string;

    @Description('The whole markdown, frontmatter included; the frontmatter the knowledge base expects is in `conventions`. Not a patch.')
    @Required()
    @MinLength(1)
    public content: string;

    @Description('Required to rewrite: the version your change was made to — from `read`, your last write of it, or a refusal\'s `current`. Leave it out to create.')
    @Property()
    public version?: string;

    @Description('Why, in a line or a paragraph. The commit message\'s body.')
    @Property()
    public message?: string;
}
