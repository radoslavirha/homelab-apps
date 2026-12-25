/** The X that closes a panel or a dialog. */
export const CloseButton = ({ onClick }: { onClick: () => void }) => (
    <button type="button" className="btn btn--ghost btn--sm close-button" aria-label="Close" onClick={onClick}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d="M3 3l10 10M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
    </button>
);
