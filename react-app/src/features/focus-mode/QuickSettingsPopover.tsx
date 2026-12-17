import React, { useEffect, useRef, useState } from 'react';
import type { FocusBackdropStyle } from '../../services/PreferencesService';
import { openSettingsModal } from '../settings/settingsModalEvents';
import { useI18n } from '../../hooks/useI18n';

interface QuickSettingsPopoverProps {
    backdropStyle: FocusBackdropStyle;
    onChangeBackdrop: (style: FocusBackdropStyle) => void;
    showClock: boolean;
    onToggleClock: (value: boolean) => void;
    onOpenShortcuts: () => void;
}

const QuickSettingsPopover: React.FC<QuickSettingsPopoverProps> = ({
    backdropStyle,
    onChangeBackdrop,
    showClock,
    onToggleClock,
    onOpenShortcuts,
}) => {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (e: MouseEvent) => {
            if (!wrapperRef.current?.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown, true);
        document.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [open]);

    return (
        <div className="focus-settings-wrapper" ref={wrapperRef}>
            <button
                type="button"
                className={`focus-top-btn ${open ? 'active' : ''}`}
                onClick={() => setOpen((prev) => !prev)}
                title={t('quickSettingsTitle')}
                aria-label={t('quickSettingsTitle')}
                aria-haspopup="menu"
                aria-expanded={open}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M19.14 12.94c.04-.31.06-.63.06-.94 0-.31-.02-.63-.06-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96a.49.49 0 0 0-.59.22L2.74 8.87a.48.48 0 0 0 .12.61l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.49.49 0 0 0-.12-.61l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z" />
                </svg>
            </button>

            {open && (
                <div className="focus-settings-popover" role="menu" aria-label={t('quickSettingsTitle')}>
                    <div className="focus-settings-group">
                        <span className="focus-settings-label">{t('quickSettingsBackdrop')}</span>
                        <div className="focus-segmented">
                            {(['mesh', 'blur', 'oled'] as const).map((style) => (
                                <button
                                    key={style}
                                    type="button"
                                    className={`focus-segmented-btn ${backdropStyle === style ? 'active' : ''}`}
                                    onClick={() => onChangeBackdrop(style)}
                                >
                                    {style === 'mesh'
                                        ? t('backdropMesh')
                                        : style === 'blur'
                                            ? t('backdropBlur')
                                            : t('backdropOled')}
                                </button>
                            ))}
                        </div>
                    </div>

                    <button
                        type="button"
                        role="menuitemcheckbox"
                        aria-checked={showClock}
                        className="focus-settings-row"
                        onClick={() => onToggleClock(!showClock)}
                    >
                        <span>{t('quickSettingsClock')}</span>
                        <span className={`focus-mini-check ${showClock ? 'on' : ''}`}>{showClock ? '✓' : ''}</span>
                    </button>

                    <div className="focus-settings-divider" />

                    <button
                        type="button"
                        role="menuitem"
                        className="focus-settings-row"
                        onClick={() => {
                            setOpen(false);
                            onOpenShortcuts();
                        }}
                    >
                        <span>{t('quickSettingsShortcuts')}</span>
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        className="focus-settings-row muted"
                        onClick={() => {
                            setOpen(false);
                            openSettingsModal('focus');
                        }}
                    >
                        <span>{t('quickSettingsAllOptions')}</span>
                    </button>
                </div>
            )}
        </div>
    );
};

export default QuickSettingsPopover;
