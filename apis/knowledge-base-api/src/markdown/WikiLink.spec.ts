import { describe, expect, it } from 'vitest';
import { WikiLink } from './WikiLink.js';

describe('WikiLink', () => {
    it.each([
        ['[[folder/doc]]', '/folder/doc.md'],
        ['[[folder/doc.md]]', '/folder/doc.md'],
        ['[[folder/doc#A heading]]', '/folder/doc.md#A heading'],
        ['[[folder/doc|the text]]', '/folder/doc.md'],
        ['[[folder/doc#A heading|the text]]', '/folder/doc.md#A heading'],
        [' [[ folder/doc ]] ', '/folder/doc.md'],
        ['[[/folder/doc]]', '/folder/doc.md'],
        ['[[//folder/doc]]', '/folder/doc.md'],
        ['[[folder/doc#]]', '/folder/doc.md'],
        // The end of a name is no extension unless it looks like one.
        ['[[release-1.2]]', '/release-1.2.md'],
        ['[[v1.2-notes]]', '/v1.2-notes.md'],
        ['[[page.mdx]]', '/page.mdx'],
        // A path in a wiki link is not a URL.
        ['[[100% done?]]', '/100%25 done%3F.md']
    ])('reads %s as %s', (value, href) => {
        expect(WikiLink.toHref(value)).toBe(href);
    });

    it.each(['folder/doc.md', '[doc](folder/doc.md)', '[[]]', '[[ ]]', '[[/]]', '[[#heading]]', '[[a]] and [[b]]', '[[a]', ''])('takes "%s" for no wiki link', (value) => {
        expect(WikiLink.toHref(value)).toBeNull();
    });
});
