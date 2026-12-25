import type React from 'react';
import { Container, Stack, Text, Title } from '@mantine/core';

export interface SignInProps {
    /** Name of the app. */
    readonly title: string;
    /** How to sign in: a button, or a form. */
    readonly children: React.ReactNode;
}

/** What a visitor who is not signed in sees instead of the app. */
export const SignIn = ({ title, children }: SignInProps): React.JSX.Element => (
    <Container component="section" size="xs" py="xl">
        <Stack align="center" ta="center">
            <Title order={1} size="h2">{title}</Title>
            <Text>You need to sign in to use this application.</Text>
            {children}
        </Stack>
    </Container>
);
