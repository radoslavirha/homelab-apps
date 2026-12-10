interface Props {
    direction: 'back' | 'forward';
    disabled: boolean;
    onClick: () => void;
}

/** The back or forward arrow of the document preview. */
export const HistoryButton = ({ direction, disabled, onClick }: Props) => (
    <button
        type="button"
        className="btn btn--ghost btn--sm history-button"
        aria-label={direction === 'back' ? 'Back' : 'Forward'}
        disabled={disabled}
        onClick={onClick}
    >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path
                d={direction === 'back' ? 'M14 8H2M7 3L2 8l5 5' : 'M2 8h12M9 3l5 5-5 5'}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    </button>
);
