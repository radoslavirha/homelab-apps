import { Anchor, Button, Group, Stack } from '@mantine/core';
import type { QrCode } from '../api/types.js';

interface Props {
    qrCode: QrCode;
    /** Base URL of the QR Manager API, e.g. http://api.server2.home/iot/qr-manager */
    apiBaseURL: string;
    /** Display size in CSS pixels. SVG scales freely; default tuned for visualisation. */
    displaySize?: number;
    /** PNG download size in pixels. 1024 = ~26mm at Prusa MK4S 0.4mm nozzle resolution. */
    downloadSize?: number;
}

export const QrImage = ({ qrCode, apiBaseURL, displaySize = 320, downloadSize = 1024 }: Props) => {
    const imageBase = `${apiBaseURL}/qr-codes/${qrCode.id}/image`;

    return (
        <Stack component="figure" align="center" gap="xs" m={0}>
            <img
                className="qr-image__code"
                src={`${imageBase}?format=svg`}
                alt={`QR code for ${qrCode.label}`}
                width={displaySize}
                height={displaySize}
            />
            <figcaption>
                <Anchor href={qrCode.qrURL} style={{ overflowWrap: 'anywhere' }}>{qrCode.qrURL}</Anchor>
            </figcaption>
            <Group justify="center" gap="xs">
                <Button
                    component="a"
                    variant="default"
                    size="xs"
                    href={`${imageBase}?format=svg&download=1`}
                    download={`${qrCode.slug}.svg`}
                >
                    Download SVG (vector — best for print)
                </Button>
                <Button
                    component="a"
                    variant="default"
                    size="xs"
                    href={`${imageBase}?format=png&size=${downloadSize}&download=1`}
                    download={`${qrCode.slug}.png`}
                >
                    Download PNG ({downloadSize}px)
                </Button>
            </Group>
        </Stack>
    );
};
