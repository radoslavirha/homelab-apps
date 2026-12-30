import type React from 'react';
import { Alert, Code, Container, Stack, Text } from '@mantine/core';

export interface ConfigErrorProps {
    /** What the app could not start with, usually what loading its configuration was rejected with. */
    readonly error: unknown;
    /** What to do about it. Without it the page only says that the error was not expected. */
    readonly hint?: string | undefined;
}

/** Shown instead of the app when it cannot start, because it renders only with a valid `config.json`. */
export const ConfigError = ({ error, hint = 'Unexpected error while starting the app.' }: ConfigErrorProps): React.JSX.Element => (
    <Container size="sm" py="xl">
        <Alert color="red" title="Configuration Error">
            <Stack gap="sm">
                <Code block style={{ whiteSpace: 'pre-wrap' }}>{error instanceof Error ? error.message : String(error)}</Code>
                <Text size="sm">{hint}</Text>
            </Stack>
        </Alert>
    </Container>
);
