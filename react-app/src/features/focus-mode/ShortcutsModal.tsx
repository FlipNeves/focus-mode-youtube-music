import React, { useEffect } from 'react';
import { useI18n } from '../../hooks/useI18n';

interface ShortcutsModalProps {
    onClose: () => void;
}

const ShortcutsModal: React.FC<ShortcutsModalProps> = ({ onClose }) => {
    const { t } = useI18n();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape' || e.key === '?') {
                e.preventDefault();
                e.stopPropagation();
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown, true);
        return () => document.removeEventListener('keydown', handleKeyDown, true);
    }, [onClose]);

    const playbackShortcuts = [
        { key: 'Space', label: t('shortcutPlayPause') },
        { key: '← / →', label: t('shortcutSeek') },
        { key: 'N / P', label: t('shortcutPrevNext') },
        { key: '↑ / ↓', label: t('shortcutVolume') },
        { key: 'M', label: t('shortcutMute') },
        { key: 'S', label: t('shortcutShuffle') },
        { key: 'R', label: t('shortcutRepeat') },
    ];

    const interfaceShortcuts = [
        { key: 'Alt+Shift+F', label: t('shortcutFocusGlobal') },
        { key: 'L', label: t('shortcutLyrics') },
        { key: 'V', label: t('shortcutVideo') },
        { key: 'I', label: t('shortcutPiP') },
        { key: 'F', label: t('shortcutFullscreen') },
        { key: 'Ctrl+K / /', label: t('shortcutSearch') },
        { key: '?', label: t('shortcutHelp') },
        { key: 'Esc', label: t('shortcutExit') },
    ];

    return (
        <div className="focus-shortcuts-backdrop" onClick={onClose}>
            <div
                className="focus-shortcuts-modal"
                role="dialog"
                aria-modal="true"
                aria-label={t('shortcutsTitle')}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="focus-shortcuts-header">
                    <h2>{t('shortcutsTitle')}</h2>
                    <button
                        type="button"
                        className="focus-shortcuts-close"
                        onClick={onClose}
                        aria-label={t('close')}
                    >
                        ×
                    </button>
                </div>

                <div className="focus-shortcuts-grid">
                    <div>
                        <h3>{t('shortcutsSectionPlayback')}</h3>
                        <ul>
                            {playbackShortcuts.map((item) => (
                                <li key={item.key}>
                                    <span>{item.label}</span>
                                    <kbd>{item.key}</kbd>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <h3>{t('shortcutsSectionInterface')}</h3>
                        <ul>
                            {interfaceShortcuts.map((item) => (
                                <li key={item.key}>
                                    <span>{item.label}</span>
                                    <kbd>{item.key}</kbd>
                                </li>
                            ))}
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ShortcutsModal;
