import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

@Description('The document was written (git: committed).')
@AdditionalProperties(false)
export class DocumentsPutResponse {
    @Required()
    @Example('content/specs/2026-10-20-kb-write-tool/spec.md')
    public id: string;

    @Description('Its new version (for git, the blob SHA): what the next rewrite passes. No need to wait for indexing.')
    @Required()
    public version: string;

    @Description('The change the write made (git: the commit SHA).')
    @Required()
    public commit: string;
}
