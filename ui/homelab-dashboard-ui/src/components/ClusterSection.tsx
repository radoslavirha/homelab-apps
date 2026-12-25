import { Box, ColorSwatch, Divider, Group, SimpleGrid, Text } from '@mantine/core';
import type { Cluster } from '../types.js';
import { Tile } from './Tile.js';

interface Props {
    cluster: Cluster;
}

export function ClusterSection({ cluster }: Props) {
    return (
        <Box component="section" mb="xl">
            <Group gap="xs" mb="sm" wrap="nowrap">
                <ColorSwatch color={cluster.color} size={10} withShadow={false} />
                <Text size="sm" fw={600} c="dimmed" tt="uppercase">
                    {cluster.label} &mdash; {cluster.ip}
                </Text>
                <Divider flex={1} />
                <Text size="sm" c="dimmed">{cluster.services.length}</Text>
            </Group>
            <SimpleGrid minColWidth={180} spacing="xs">
                {cluster.services.map(svc => (
                    <Tile key={svc.hostname} svc={svc} color={cluster.color} />
                ))}
            </SimpleGrid>
        </Box>
    );
}
