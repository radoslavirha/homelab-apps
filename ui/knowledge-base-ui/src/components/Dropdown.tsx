import { useEffect, useId, useRef } from 'react';
import type { ReactNode, Ref } from 'react';

interface Props {
    /** The button's content. */
    label: ReactNode;
    /** What the panel holds, for a screen reader. */
    panelLabel: string;
    open: boolean;
    onToggle: () => void;
    onClose: () => void;
    buttonRef?: Ref<HTMLButtonElement>;
    className?: string;
    children: ReactNode;
}

/**
 * A button with a panel under it. Opening moves the focus into the panel. Escape, a press outside and
 * tabbing out close it; Escape gives the focus back to the button.
 */
export const Dropdown = ({ label, panelLabel, open, onToggle, onClose, buttonRef, className = '', children }: Props) => {
    const root = useRef<HTMLDivElement>(null);
    const panel = useRef<HTMLDivElement>(null);
    const panelId = useId();
    const close = useRef(onClose);
    close.current = onClose;

    useEffect(() => {
        if (!open) return;
        panel.current?.querySelector<HTMLElement>('input, button')?.focus();
        const onPress = (event: Event) => {
            if (!root.current!.contains(event.target as Node)) close.current();
        };
        // Captured: the graph canvas may keep a press from reaching the document.
        document.addEventListener('pointerdown', onPress, true);
        return () => document.removeEventListener('pointerdown', onPress, true);
    }, [open]);

    return (
        <div
            ref={root}
            className={`dropdown ${className}`.trim()}
            onKeyDown={e => {
                if (open && e.key === 'Escape') {
                    root.current?.querySelector('button')?.focus();
                    onClose();
                }
            }}
            onBlur={e => {
                if (open && e.relatedTarget !== null && !e.currentTarget.contains(e.relatedTarget)) onClose();
            }}
        >
            <button
                ref={buttonRef}
                type="button"
                className="btn btn--ghost btn--sm dropdown__button"
                aria-expanded={open}
                aria-controls={open ? panelId : undefined}
                onClick={onToggle}
            >
                {label}
            </button>
            {open && (
                <div ref={panel} id={panelId} className="dropdown__panel" role="group" aria-label={panelLabel}>
                    {children}
                </div>
            )}
        </div>
    );
};
