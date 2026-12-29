import { TEST_SECRET } from '@radoslavirha/auth/testing';
import { McpAuthType } from '../models/config/McpAuthType.enum.js';
import { DEFAULT_SCOPES, type McpServerLocalApiKeyConfig, type McpServerOAuthConfig, type McpServerUnauthenticatedConfig } from '../models/config/McpServerAuthConfig.js';
import type { McpServerConfig } from '../models/config/McpServerConfig.js';

/** An endpoint whose `auth` is narrowed to one type, so a spec can read that type's fields. */
type ServerWith<Auth> = Omit<McpServerConfig, 'auth'> & { auth: Auth };

/** config/test.json's endpoint roles, by level: the role a test token carries for each. */
export const TEST_ROLES = { READER: 'knowledge-base-mcp-development.reader', EDITOR: 'knowledge-base-mcp-development.editor' };

export const TEST_PUBLIC_URL = 'http://localhost:4004';

/**
 * config/test.json's endpoint, inline so a spec shows what it bootstraps. Path, `kb` and `auth`
 * must stay as there: `McpEndpointService` reads the path from the config. The issuer, audience
 * and secret are `TestTokenMinter.mint`'s defaults.
 */
export const TEST_SERVER: ServerWith<McpServerOAuthConfig> = {
    path: '/development',
    kb: 'development',
    name: 'test-server',
    title: 'Test title',
    auth: {
        type: McpAuthType.OAuth,
        issuer: 'https://issuer.test/',
        audience: 'test-audience',
        key: { source: 'value', algorithm: 'HS256', value: TEST_SECRET },
        roles: { READER: [TEST_ROLES.READER], EDITOR: [TEST_ROLES.EDITOR] },
        scopes: DEFAULT_SCOPES
    }
};

/** config/test.json's second endpoint's roles, by level. */
export const TEST_LOXONE_ROLES = { READER: 'knowledge-base-mcp-loxone.reader', EDITOR: 'knowledge-base-mcp-loxone.editor' };

/** config/test.json's second endpoint: its own path, knowledge base, audience and roles. */
export const TEST_LOXONE_SERVER: ServerWith<McpServerOAuthConfig> = {
    ...TEST_SERVER,
    path: '/loxone',
    kb: 'loxone',
    name: 'loxone-server',
    title: 'Loxone title',
    auth: { ...TEST_SERVER.auth, audience: 'test-loxone-audience', roles: { READER: [TEST_LOXONE_ROLES.READER], EDITOR: [TEST_LOXONE_ROLES.EDITOR] } }
};

/** The `unauthenticated` endpoint's roles, by level. */
export const TEST_OPEN_ROLES = { READER: 'knowledge-base-mcp-open.reader', EDITOR: 'knowledge-base-mcp-open.editor' };

/**
 * An `unauthenticated` endpoint: no sign-in, every caller a reader and an editor, named by
 * `X-User` when it sends one. Not in config/test.json; a spec adds it.
 */
export const TEST_OPEN_SERVER: ServerWith<McpServerUnauthenticatedConfig> = {
    path: '/open',
    kb: 'open',
    name: 'open-server',
    title: 'Open title',
    auth: {
        type: McpAuthType.Unauthenticated,
        roles: { READER: [TEST_OPEN_ROLES.READER], EDITOR: [TEST_OPEN_ROLES.EDITOR] },
        defaultSubject: 'developer',
        subjectHeader: 'X-User',
        subjectKind: 'human'
    }
};

/** The `local-api-key` endpoint's roles, by level. */
export const TEST_KEY_ROLES = { READER: 'knowledge-base-mcp-keys.reader', EDITOR: 'knowledge-base-mcp-keys.editor' };

/** The keys of the `local-api-key` endpoint's users: an editor, a reader, and one holding no role of it. */
export const TEST_KEYS = { jdoe: 'test-key-jdoe', viewer: 'test-key-viewer', stranger: 'test-key-stranger' };

/** A `local-api-key` endpoint. Not in config/test.json; a spec adds it. */
export const TEST_KEY_SERVER: ServerWith<McpServerLocalApiKeyConfig> = {
    path: '/keys',
    kb: 'keys',
    name: 'key-server',
    title: 'Key title',
    auth: {
        type: McpAuthType.LocalApiKey,
        users: {
            jdoe: { key: { source: 'value', value: TEST_KEYS.jdoe }, roles: [TEST_KEY_ROLES.READER, TEST_KEY_ROLES.EDITOR], subjectKind: 'human' },
            viewer: { key: { source: 'value', value: TEST_KEYS.viewer }, roles: [TEST_KEY_ROLES.READER], subjectKind: 'human' },
            stranger: { key: { source: 'value', value: TEST_KEYS.stranger }, roles: ['knowledge-base-mcp-other.reader'], subjectKind: 'human' }
        },
        roles: { READER: [TEST_KEY_ROLES.READER], EDITOR: [TEST_KEY_ROLES.EDITOR] }
    }
};

/** config/test.json's `mcpServers`: the two endpoints, in its order. */
export const TEST_SERVERS = [TEST_SERVER, TEST_LOXONE_SERVER];
