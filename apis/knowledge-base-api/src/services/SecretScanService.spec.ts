import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SecretScanService } from './SecretScanService.js';

// Built at runtime, so no secret-shaped literal sits in this public repository for a scanner to flag.
const join = (...parts: string[]): string => parts.join('');
/** Characters without an order: secretlint takes a run such as `abcdef` or `123456` for a dummy value. */
const mixed = (length: number): string => 'Zq8vK2mXr9TbL4wPn7YsH3dFj6Gc5R'.repeat(4).slice(0, length);

const AWS_KEY_ID = join('AK', 'IA', 'Z7Q2M4X9K1B8T3WP');
const LANGFUSE_KEY = join('s', 'k-', 'lf-', '7c1e94b8-0d5f-4a63-9e27-b41d08f6c35a');

describe('SecretScanService', () => {
    let secrets: SecretScanService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        secrets = PlatformTest.get<SecretScanService>(SecretScanService);
    });
    afterEach(PlatformTest.reset);

    it.each([
        // The last six characters are the checksum of the thirty before them.
        ['github', `token ${join('gh', 'p_', mixed(30), '3txTeh')}`],
        ['github', join('github_', 'pat_', mixed(82))],
        ['aws', AWS_KEY_ID],
        ['aws', `AWS_SECRET_ACCESS_KEY=${mixed(40)}`],
        ['slack', join('xo', 'xb-', '2384719604-5817263940-', mixed(24))],
        ['anthropic', join('s', 'k-', 'ant-api03-', mixed(93), 'AA')],
        ['openrouter', join('s', 'k-', 'or-v1-', '7c1e94b80d5f2a63'.repeat(4))],
        ['langfuse', LANGFUSE_KEY],
        ['database-connection-string', 'postgres://app:s3cretpw@db.internal:5432/app']
    ])('finds a token of a provider, naming the rule: %s', async (rule, text) => {
        expect.assertions(1);

        await expect(secrets.scan(text)).resolves.toEqual({ line: 1, kind: `a known secret format (${rule})` });
    });

    it.each([
        ['a private key', join('-----BEGIN OPENSSH ', 'PRIVATE KEY-----')],
        ['a JWT', join('ey', 'JhbGciOiJIUzI1NiJ9.', 'ey', 'JzdWIiOiIxMjM0NTY3ODkwIn0.', 'dozjgNryP4J3jVmNHl0w5N')],
        ['a credential in a URL', 'mqtt://app:s3cretpw@broker:1883'],
        ['a secret with its value', 'password: hunter2hunter2'],
        ['a secret with its value', 'CLIENT_SECRET="x8f0aa91b2c3"'],
        ['a secret store path', 'Stored at kv/data/homelab/knowledge-base-mcp.'],
        ['a high-entropy string', mixed(24)],
        // A GitHub token with a wrong checksum is none for secretlint.
        ['a high-entropy string', join('gh', 'p_', mixed(36))]
    ])('finds %s', async (kind, text) => {
        expect.assertions(1);

        await expect(secrets.scan(text)).resolves.toEqual({ line: 1, kind });
    });

    it.each([
        ['a secret with its value', 'password: hunter2hunter2'],
        ['a known secret format (aws)', AWS_KEY_ID]
    ])('says on which line, never what: %s', async (kind, text) => {
        expect.assertions(1);

        await expect(secrets.scan(`# Title\n\nSome text.\r\n${text}\n`)).resolves.toEqual({ line: 4, kind });
    });

    it.each([
        ['a secret with its value', `password: hunter2hunter2\n${AWS_KEY_ID}\n${AWS_KEY_ID}`],
        ['a known secret format (aws)', `${AWS_KEY_ID}\npassword: hunter2hunter2`],
        ['a known secret format (langfuse)', `${LANGFUSE_KEY}\n${AWS_KEY_ID}`],
        ['a known secret format (aws)', `password: hunter2hunter2 ${AWS_KEY_ID}`]
    ])('answers the finding on the lowest line, on the same line the provider\'s: %s', async (kind, text) => {
        expect.assertions(1);

        await expect(secrets.scan(text)).resolves.toEqual({ line: 1, kind });
    });

    it.each([
        ['disable', `<!-- secretlint-disable -->\n${AWS_KEY_ID}`],
        ['disable-next-line', `<!-- secretlint-disable-next-line -->\n${AWS_KEY_ID}`]
    ])('is not switched off by a secretlint-%s comment in the text', async (_comment, text) => {
        expect.assertions(1);

        await expect(secrets.scan(text)).resolves.toEqual({ line: 2, kind: 'a known secret format (aws)' });
    });

    it.each([
        ['the words, without a value', 'The MCP server calls the API with its own token, never the user\'s password or client secret.'],
        ['a word with a value that holds no digit', 'token: the-client-credentials-one'],
        ['a secret store named, not a path', 'The secret lives in OpenBao, at the path the chart names.'],
        ['commit and blob SHAs', 'Pushed at 7a900e7; blob 95b966ae1c166bd92f8ae7d1c313e738c731dfc3, commit 7638417db6d59f3c431d3e1f261cc637155684cd.'],
        ['a UUID', '550e8400-e29b-41d4-a716-446655440000'],
        ['paths and slugs', 'https://github.com/radoslavirha/homelab-apps/blob/main/apis/knowledge-base-api/src/Server.ts and work/2026-10-20-kb-write-tool/spec.md'],
        ['identifiers', 'DocumentsGetResponseVersion2 and ROLE_EDITOR_2026 and knowledge-base-api.editor'],
        ['a URL without a password', 'https://user@github.com/x and http://localhost:4003/health'],
        ['the id of an AWS account', 'AWS_ACCOUNT_ID=4815-1623-4299']
    ])('passes %s', async (_case, text) => {
        expect.assertions(1);

        await expect(secrets.scan(text)).resolves.toBeNull();
    });
});
