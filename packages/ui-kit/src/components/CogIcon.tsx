import type React from 'react';

/** The one icon of the kit, drawn here so that no icon library is needed: a hub, a ring and eight teeth. */
export const CogIcon = (): React.JSX.Element => (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" aria-hidden="true">
        <circle cx="12" cy="12" r="2.75" strokeWidth="1.75" />
        <circle cx="12" cy="12" r="6.75" strokeWidth="1.75" />
        <circle cx="12" cy="12" r="9" strokeWidth="2.75" pathLength="80" strokeDasharray="4.5 5.5" />
    </svg>
);
