import { Fieldset, Group, NativeSelect } from '@mantine/core';
import type { QrCodeListFilter, QrType } from '../api/types.js';
import { QR_TYPES } from '../api/types.js';

interface Props {
    value: QrCodeListFilter;
    onChange: (next: QrCodeListFilter) => void;
}

const ALL = { value: '', label: 'All' };

export const Filters = ({ value, onChange }: Props) => (
    <Fieldset legend="Filters">
        <Group>
            <NativeSelect
                label="Type"
                data={[ALL, ...QR_TYPES]}
                value={value.type ?? ''}
                onChange={e => onChange({ ...value, type: e.target.value === '' ? undefined : (e.target.value as QrType) })}
            />
            <NativeSelect
                label="Active"
                data={[ALL, { value: 'true', label: 'Active only' }, { value: 'false', label: 'Inactive only' }]}
                value={value.active === undefined ? '' : String(value.active)}
                onChange={e => {
                    if (e.target.value === '') {
                        onChange({ ...value, active: undefined });
                    } else {
                        onChange({ ...value, active: e.target.value === 'true' });
                    }
                }}
            />
        </Group>
    </Fieldset>
);
