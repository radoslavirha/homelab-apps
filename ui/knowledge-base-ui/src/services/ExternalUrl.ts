/** What the graph calls a URL documents link to, and whether the UI may open it. */
export class ExternalUrl {
    private static readonly WEB = /^(?:https?:)?\/\//i;
    private static readonly MAIL = /^mailto:/i;

    /**
     * On GitHub `<repo>/<last segment>`, and `<repo>@<sha7>` for a commit; elsewhere
     * `<host>/<last segment>`. Anything that is not a web address is its own label.
     */
    public label(url: string): string {
        const parsed = this.web(url);
        if (parsed === undefined) return url;
        const segments = parsed.pathname.split('/').filter(segment => segment !== '').map(segment => this.decode(segment));
        const [, repo, section, sha] = segments;
        if (parsed.hostname === 'github.com' && repo !== undefined) {
            if (section === 'commit' && sha !== undefined) return `${repo}@${sha.slice(0, 7)}`;
            return segments.length === 2 ? repo : `${repo}/${segments.at(-1)}`;
        }
        const last = segments.at(-1);
        return last === undefined ? parsed.host : `${parsed.host}/${last}`;
    }

    /** The text of the button that opens it: a github.com address is named as a document's GitHub link is. */
    public action(url: string): string {
        return this.web(url)?.hostname === 'github.com' ? 'Open on GitHub' : 'Open link';
    }

    /** Only `http(s)`, `//…` and `mailto:` become a link: a document may name any scheme. */
    public openable(url: string): boolean {
        return ExternalUrl.WEB.test(url) || ExternalUrl.MAIL.test(url);
    }

    private web(url: string): URL | undefined {
        if (!ExternalUrl.WEB.test(url)) return undefined;
        try {
            return new URL(url, 'https://base.invalid');
        } catch {
            return undefined;
        }
    }

    /** Percent-decoded; kept as written when it is not valid percent-encoding. */
    private decode(value: string): string {
        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }
}
