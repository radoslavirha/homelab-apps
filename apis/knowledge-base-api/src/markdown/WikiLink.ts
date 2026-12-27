import { CommonUtils, StringUtils } from '@radoslavirha/utils';

/** `[[path]]`, `[[path#heading]]`, `[[path|text]]`, or both; the text is not kept. */
const WIKI_LINK = /^\[\[([^[\]|#]+)(?:#([^[\]|]*))?(?:\|[^[\]]*)?\]\]$/;

/** A letter first, so that the end of `release-1.2` is part of the name. */
const EXTENSION = /\.[a-z][a-z0-9]*$/i;

/** What a URL would read as something else; a path in a wiki link is written as it is. */
const RESERVED = /[%?]/g;

/**
 * A link written as `[[folder/doc]]`: a path from the content root, or, in a mirrored document, from
 * its repository's folder. `.md` is added to a path without an extension.
 */
export class WikiLink {
    /** `value` as the address a link in the body would have; `null` when it is no wiki link. */
    public static toHref(value: string): string | null {
        const match = WIKI_LINK.exec(value.trim());

        if (CommonUtils.isNull(match)) {
            return null;
        }

        // A second leading `/` would make it an external address.
        const path = match[1].trim().replace(/^\/+/, '');

        if (!StringUtils.isNotEmpty(path)) {
            return null;
        }

        const heading = match[2]?.trim();
        const file = EXTENSION.test(path) ? path : `${path}.md`;

        return `/${WikiLink.escape(file)}${StringUtils.isNotEmpty(heading) ? `#${WikiLink.escape(heading)}` : ''}`;
    }

    private static escape(text: string): string {
        return text.replace(RESERVED, encodeURIComponent);
    }
}
