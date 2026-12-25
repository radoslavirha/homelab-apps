import { useEffect, useRef } from 'react';
import { Button, Menu, Text } from '@mantine/core';
import type { Facet } from '../model/Facet.js';

interface Props {
    facet: Facet;
    /** The facet's name on the page. */
    label: string;
    /** The picked values; none while the filter was only just added. */
    values: readonly string[];
    opened: boolean;
    onOpenedChange: (opened: boolean) => void;
    /** Opens its values as soon as it is there: the reader has just added the filter. */
    startsOpen: boolean;
    onChange: (values: string[]) => void;
    onRemove: () => void;
}

/** More picked values than this are counted, not listed. */
const LISTED = 2;

/** One filter in use: what it lets through, its values to tick under it, and a button that removes it. */
export const FacetPill = ({ facet, label, values, opened, onOpenedChange, startsOpen, onChange, onRemove }: Props) => {
    const button = useRef<HTMLButtonElement>(null);
    const summary = values.length > LISTED ? `${values.length} values` : values.join(', ');

    // The button is focused before the menu opens, because closing the menu gives the focus back to where it was.
    useEffect(() => {
        if (startsOpen) {
            button.current?.focus();
            onOpenedChange(true);
        }
    }, []);

    return (
        <Button.Group maw="100%">
            <Menu position="bottom-start" clickOutsideCapture opened={opened} onChange={onOpenedChange}>
                <Menu.Target>
                    <Button ref={button} variant="default" size="xs" miw={0} title={values.join(', ')}>
                        <Text span inherit truncate maw="18rem">{label}: {values.length === 0 ? 'any' : summary}</Text>
                    </Button>
                </Menu.Target>
                <Menu.Dropdown className="menu-list">
                    {facet.values?.map(value => (
                        <Menu.CheckboxItem
                            key={value}
                            checked={values.includes(value)}
                            onChange={checked => onChange(checked ? [...values, value] : values.filter(other => other !== value))}
                        >
                            {value}
                        </Menu.CheckboxItem>
                    ))}
                </Menu.Dropdown>
            </Menu>
            <Button variant="default" size="xs" flex="none" aria-label={`Remove filter ${label}`} onClick={onRemove}>×</Button>
        </Button.Group>
    );
};
