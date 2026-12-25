/**
 * `config/test.json`'s roles for the `development` knowledge base, by level. Two kinds per level,
 * as a deployment maps them: the knowledge base's own role, and one every knowledge base lists
 * (an operator or the MCP server's account).
 */
export const DEVELOPMENT_ROLES = {
    READER: 'knowledge-base-development.reader',
    EDITOR: 'knowledge-base-development.editor',
    ADMIN: 'knowledge-base-development.admin'
};

export const API_ROLES = {
    READER: 'knowledge-base-api.reader',
    EDITOR: 'knowledge-base-api.editor',
    ADMIN: 'knowledge-base-api.admin'
};
