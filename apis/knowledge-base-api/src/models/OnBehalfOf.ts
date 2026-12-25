/**
 * A service that writes for a person (the MCP server, with its own token) names that person in this
 * header; the commit's `On-behalf-of:` trailer carries it. Only a service may name somebody else, see
 * `OnBehalfOfService`. A username only — no newline can reach the commit message.
 */
export const ON_BEHALF_OF_HEADER = 'On-Behalf-Of';

/** An Authentik username: letters, digits and `_ . @ + -`, up to 150 characters. */
export const ON_BEHALF_OF_PATTERN = /^[\w.@+-]{1,150}$/;
