import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { SELECTORS } from '../../constants';
import { isReloadShortcut } from '../../services/ReloadShortcut';
import { useI18n } from '../../hooks/useI18n';

const ReloadConfirmModal: React.FC = () => {
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [songTitle, setSongTitle] = useState('');
    const cancelBtnRef = useRef<HTMLButtonElement>(null);
    const confirmBtnRef = useRef<HTMLButtonElement>(null);

    const confirmReload = useCallback(() => {
        setOpen(false);
        window.postMessage({ type: 'YTM_BYPASS_BEFOREUNLOAD_AND_RELOAD' }, window.location.origin);
        window.setTimeout(() => {
            window.location.reload();
        }, 250);
    }, []);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (open) {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    event.stopPropagation();
                    setOpen(false);
                    return;
                }
                if (isReloadShortcut(event)) {
                    event.preventDefault();
                    event.stopPropagation();
                    return;
                }
                if (event.key === 'Enter' && document.activeElement !== cancelBtnRef.current) {
                    event.preventDefault();
                    event.stopPropagation();
                    confirmReload();
                }
                return;
            }

            if (!isReloadShortcut(event)) return;

            const video = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
            const isPlaying = Boolean(video && !video.paused && !video.ended && video.readyState > 0);
            if (!isPlaying) return;

            event.preventDefault();
            event.stopPropagation();
            const activeTitle = document.querySelector(SELECTORS.TITLE)?.textContent?.trim() || '';
            setSongTitle(activeTitle);
            setOpen(true);
        };

        window.addEventListener('keydown', handleKeyDown, true);
        return () => window.removeEventListener('keydown', handleKeyDown, true);
    }, [open, confirmReload]);

    useEffect(() => {
        if (!open) return;
        confirmBtnRef.current?.focus();
    }, [open]);

    if (!open) return null;

    const description = songTitle
        ? t('reloadModalDescWithSong', { song: songTitle })
        : t('reloadModalDescGeneric');

    return ReactDOM.createPortal(
        <div
            className="fmp-reload-modal-backdrop"
            onClick={() => setOpen(false)}
        >
            <div
                className="fmp-reload-modal"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="fmp-reload-title"
                aria-describedby="fmp-reload-desc"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="fmp-reload-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                        <path d="M17.65 6.35A7.958 7.958 0 0 0 12 4c-4.42 0-7.99 3.58-7.99 8s3.57 8 7.99 8c3.73 0 6.84-2.55 7.73-6h-2.08A5.99 5.99 0 0 1 12 18c-3.31 0-6-2.69-6-6s2.69-6 6-6c1.66 0 3.14.69 4.22 1.78L13 11h7V4l-2.35 2.35z" />
                    </svg>
                </div>
                <h2 id="fmp-reload-title" className="fmp-reload-title">
                    {t('reloadModalTitle')}
                </h2>
                <p id="fmp-reload-desc" className="fmp-reload-desc">
                    {description}
                </p>
                <div className="fmp-reload-actions">
                    <button
                        ref={cancelBtnRef}
                        type="button"
                        className="fmp-reload-btn ghost"
                        onClick={() => setOpen(false)}
                    >
                        {t('reloadModalCancel')}
                    </button>
                    <button
                        ref={confirmBtnRef}
                        type="button"
                        className="fmp-reload-btn primary"
                        onClick={confirmReload}
                    >
                        {t('reloadModalConfirm')}
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ReloadConfirmModal;
