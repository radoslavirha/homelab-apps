import { ProviderScope, Scope, Service } from '@tsed/di';
import type { Root } from 'mdast';
import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { gfm } from 'micromark-extension-gfm';

/** Parses GitHub-flavoured markdown into an mdast tree. Frontmatter is split off before this. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class MarkdownParserService {
    public parse(markdown: string): Root {
        return fromMarkdown(markdown, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] });
    }
}
