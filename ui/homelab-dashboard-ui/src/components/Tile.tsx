import type { CSSProperties } from 'react';
import { Avatar, Box, Group, Paper, Text } from '@mantine/core';
import type { Service } from '../types.js';

interface Props {
    svc: Service;
    color: string;
}

export function Tile({ svc, color }: Props) {
    const origin = (() => {
        try {
            return new URL(svc.url).origin;
        } catch {
            return null;
        }
    })();

    return (
        <Paper
            component="a"
            className="tile"
            style={{ '--tile-accent': color } as CSSProperties}
            href={svc.url}
            target="_blank"
            rel="noopener noreferrer"
            withBorder
            p="sm"
        >
            <Group gap="sm" wrap="nowrap">
                {/* The letters show when the service has no icon or it does not load. */}
                <Avatar
                    className="tile__icon"
                    src={origin && `${origin}/favicon.ico`}
                    alt=""
                    imageProps={{ loading: 'lazy' }}
                    size="sm"
                    radius="sm"
                >
                    {svc.name.slice(0, 3)}
                </Avatar>
                <Box flex={1} miw={0}>
                    <Text size="sm" fw={500} c="bright" truncate>{svc.name}</Text>
                    <Text size="xs" c="dimmed" truncate>{svc.hostname}</Text>
                </Box>
            </Group>
        </Paper>
    );
}
