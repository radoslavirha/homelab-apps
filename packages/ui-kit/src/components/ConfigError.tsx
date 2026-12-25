import type React from 'react';
import { Alert, Code, Container, Stack, Text } from '@mantine/core';
import { RuntimeConfigError } from '@radoslavirha/ui-runtime';
import type { RuntimeConfigErrorReason } from '@radoslavirha/ui-runtime';

export interface ConfigErrorProps {
    /** What `loadConfig()` was rejected with. */
    readonly error: unknown;
}

/**
 * Guidance per failure reason. In Kubernetes a bad config is caught by the validating initContainer long before the
 * browser sees it, so anything shown here means a local run or a hand-edited file.
 */
const HINTS: Record<RuntimeConfigErrorReason, string> = {
    'not-found': 'Create public/config.json, or mount it as a ConfigMap at /usr/share/nginx/html/config.json.',
    'not-json': 'nginx must serve config.json before the SPA catch-all, or the response is index.html.',
    'invalid': 'config.json was loaded but does not match the schema in src/runtime/RuntimeConfig.ts.',
    'network': 'The config request never completed — check the dev server or the network.'
};

/** Shown instead of the app when it cannot start, because it renders only with a valid `config.json`. */
export const ConfigError = ({ error }: ConfigErrorProps): React.JSX.Element => (
    <Container size="sm" py="xl">
        <Alert color="red" title="Configuration Error">
            <Stack gap="sm" style={{ overflowWrap: 'anywhere' }}>
                <Code block style={{ whiteSpace: 'pre-wrap' }}>{error instanceof Error ? error.message : String(error)}</Code>
                <Text size="sm">
                    {error instanceof RuntimeConfigError ? HINTS[error.reason] : 'Unexpected error while starting the app.'}
                </Text>
            </Stack>
        </Alert>
    </Container>
);
