import type { ReactNode } from 'react';
import { Button } from '@mantine/core';
import { NavLink, useMatch } from 'react-router-dom';

interface Props {
    to: string;
    /** Marks the link only on exactly this route, not on the routes below it. */
    end?: boolean;
    children: ReactNode;
}

/** A link of the header that stands out while its page is open. */
export const HeaderLink = ({ to, end = false, children }: Props) => {
    const isOpen = useMatch({ path: to, end }) !== null;

    return (
        <Button component={NavLink} to={to} end={end} size="xs" color="gray" variant={isOpen ? 'light' : 'subtle'}>
            {children}
        </Button>
    );
};
