import React, { useCallback, useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { sessionService } from '../../services/SessionService';
import type { SessionDecision, SessionPromptRequest } from '../../types/sessions';
import { useI18n } from '../../hooks/useI18n';
import './sessions.css';

const NOTICE_DURATION_MS = 4000;

/**
 * Diálogo de confirmação exibido quando um link externo chega com música
 * tocando: tocar a seguir nesta sessão, abrir em nova sessão, substituir a
 * atual ou ignorar o link. Também mostra avisos curtos (ex.: falha na fila).
 */
const SessionPrompt: React.FC = () => {
    const { t } = useI18n();
    const [request, setRequest] = useState<SessionPromptRequest | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const dialogRef = useRef<HTMLDivElement>(null);
    const primaryRef = useRef<HTMLButtonElement>(null);

    useEffect(() => sessionService.subscribe(setRequest), []);

    useEffect(() => {
        let timeout: ReturnType<typeof setTimeout> | null = null;
        const unsubscribe = sessionService.onNotice((message) => {
            setNotice(message);
            if (timeout) clearTimeout(timeout);
            timeout = setTimeout(() => setNotice(null), NOTICE_DURATION_MS);
        });
        return () => {
            unsubscribe();
            if (timeout) clearTimeout(timeout);
        };
    }, []);

    const decide = useCallback((decision: SessionDecision) => {
        sessionService.resolvePrompt(decision);
    }, []);

    useEffect(() => {
        if (!request) return;
        primaryRef.current?.focus();

        const handleGlobalKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                decide('cancel');
            }
        };

        document.addEventListener('keydown', handleGlobalKeyDown, true);
        return () => document.removeEventListener('keydown', handleGlobalKeyDown, true);
    }, [request, decide]);

    const handleKeyDown = (event: React.KeyboardEvent) => {
        // Não deixa o Esc/atalhos vazarem para os handlers globais do Focus Mode
        event.stopPropagation();

        if (event.key === 'Escape') {
            event.preventDefault();
            decide('cancel');
            return;
        }

        if (event.key === 'Tab') {
            const buttons = Array.from(
                dialogRef.current?.querySelectorAll<HTMLElement>('button') ?? []
            );
            if (buttons.length === 0) return;

            event.preventDefault();
            const index = buttons.indexOf(document.activeElement as HTMLElement);
            const next = event.shiftKey
                ? (index <= 0 ? buttons.length - 1 : index - 1)
                : (index === buttons.length - 1 ? 0 : index + 1);
            buttons[next].focus();
        }
    };

    const noticePortal = !request && notice
        ? ReactDOM.createPortal(
            <div className="session-notice" role="status">{notice}</div>,
            document.body
        )
        : null;

    if (!request) {
        return noticePortal;
    }

    return ReactDOM.createPortal(
        <div
            className="session-prompt-backdrop"
            onClick={() => decide('cancel')}
            onKeyDown={handleKeyDown}
        >
            <div
                ref={dialogRef}
                className="session-prompt"
                role="dialog"
                aria-modal="true"
                aria-labelledby="session-prompt-title"
                aria-describedby="session-prompt-desc"
                onClick={event => event.stopPropagation()}
            >
                <div className="session-prompt-header">
                    <div className="session-prompt-icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
                            <path d="M4 6H2v14a2 2 0 0 0 2 2h14v-2H4V6zm16-4H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14H8V4h12v12z" />
                        </svg>
                    </div>
                    <h2 id="session-prompt-title" className="session-prompt-title">
                        {t('sessionPromptTitle')}
                    </h2>
                    <button
                        type="button"
                        className="session-prompt-close"
                        aria-label={t('close')}
                        onClick={() => decide('cancel')}
                    >
                        ×
                    </button>
                </div>

                <div className="session-prompt-track">
                    <span className="session-prompt-track-dot" aria-hidden="true" />
                    <div className="session-prompt-track-info">
                        <strong>{request.songTitle}</strong>
                        {request.artist && <span>{request.artist}</span>}
                    </div>
                    <span className="session-prompt-track-badge">{t('sessionPlayingBadge')}</span>
                </div>

                <p id="session-prompt-desc" className="session-prompt-desc">
                    {t('sessionPromptQuestion')}
                </p>

                <div className="session-prompt-actions">
                    {request.canQueue && (
                        <button
                            ref={primaryRef}
                            type="button"
                            className="session-btn session-btn-primary"
                            onClick={() => decide('queue')}
                        >
                            <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                                <path d="M3 10h11v2H3v-2zm0-4h11v2H3V6zm0 8h7v2H3v-2zm13-1v8l6-4-6-4z" />
                            </svg>
                            <span>{t('sessionPlayNext')}</span>
                        </button>
                    )}
                    <button
                        ref={request.canQueue ? undefined : primaryRef}
                        type="button"
                        className={`session-btn ${request.canQueue ? '' : 'session-btn-primary'}`}
                        onClick={() => decide('new')}
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                            <path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z" />
                        </svg>
                        <span>{t('sessionOpenNew')}</span>
                    </button>
                    <button
                        type="button"
                        className="session-btn"
                        onClick={() => decide('replace')}
                    >
                        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
                            <path d="M6.99 11 3 15l3.99 4v-3H14v-2H6.99v-3zM21 9l-3.99-4v3H10v2h7.01v3L21 9z" />
                        </svg>
                        <span>{t('sessionReplace')}</span>
                    </button>
                    <button
                        type="button"
                        className="session-btn session-btn-ghost"
                        onClick={() => decide('cancel')}
                    >
                        <span>{t('sessionCancel')}</span>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default SessionPrompt;
