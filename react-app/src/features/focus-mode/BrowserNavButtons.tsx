import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import { SELECTORS } from '../../constants';
import { watchDom } from '../../services/DomWatcher';
import { useI18n } from '../../hooks/useI18n';
import './styles/browser-nav.css';

const BrowserNavButtons: React.FC = () => {
    const { t } = useI18n();
    const [target, setTarget] = useState<Element | null>(null);

    useEffect(() => {
        // Se a SPA do YTM recriar a nav bar, o container é recriado
        // e o portal volta a renderizar.
        const ensureContainer = () => {
            const existing = document.getElementById('btn-browser-nav-container');
            if (existing?.isConnected) return;

            const leftContent = document.querySelector(SELECTORS.NAV_LEFT) || document.querySelector(SELECTORS.NAV_BAR);
            if (leftContent) {
                const btnContainer = document.createElement('div');
                btnContainer.id = 'btn-browser-nav-container';
                btnContainer.className = 'browser-nav-buttons-container';

                if (leftContent.classList.contains('left-content')) {
                    const logo = leftContent.querySelector('ytmusic-logo');
                    if (logo) {
                        logo.insertAdjacentElement('afterend', btnContainer);
                    } else {
                        leftContent.appendChild(btnContainer);
                    }
                } else {
                    leftContent.appendChild(btnContainer);
                }
                setTarget(btnContainer);
                return;
            }

            const rightControls = document.querySelector(SELECTORS.RIGHT_CONTROLS);
            if (rightControls) {
                const btnContainer = document.createElement('div');
                btnContainer.id = 'btn-browser-nav-container';
                btnContainer.className = 'browser-nav-buttons-container browser-nav-right';
                rightControls.prepend(btnContainer);
                setTarget(btnContainer);
            }
        };

        return watchDom(ensureContainer);
    }, []);

    if (!target) {
        return null;
    }

    return ReactDOM.createPortal(
        <>
            <button
                className="browser-nav-btn"
                title={t('navBack')}
                aria-label={t('navBackAria')}
                onClick={() => window.history.back()}
            >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                    <path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
                </svg>
            </button>
            <button
                className="browser-nav-btn"
                title={t('navForward')}
                aria-label={t('navForwardAria')}
                onClick={() => window.history.forward()}
            >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
                    <path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z" />
                </svg>
            </button>
        </>,
        target
    );
};

export default BrowserNavButtons;
