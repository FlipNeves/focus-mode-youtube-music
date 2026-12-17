import React from 'react';
import ReactDOM from 'react-dom';
import { SELECTORS } from '../../constants';
import { watchDom } from '../../services/DomWatcher';
import { useI18n } from '../../hooks/useI18n';
import FocusIcon from './FocusIcon';

interface FocusButtonProps {
    onClick: () => void;
    pipSupported?: boolean;
    isPiPOpen?: boolean;
    onTogglePiP?: () => void;
}

const FocusButton: React.FC<FocusButtonProps> = ({
    onClick,
    pipSupported = false,
    isPiPOpen = false,
    onTogglePiP,
}) => {
    const { t } = useI18n();
    const [target, setTarget] = React.useState<Element | null>(null);

    // Se a SPA do YTM recriar a barra de controles, o container é recriado
    // e o portal volta a renderizar.
    React.useEffect(() => watchDom(() => {
        const existing = document.getElementById('btn-cinema-mode-container');
        if (existing?.isConnected) {
            setTarget((prev) => (prev === existing ? prev : existing));
            return;
        }

        const rightControls = document.querySelector(SELECTORS.RIGHT_CONTROLS);
        if (!rightControls) return;

        const btnContainer = document.createElement('div');
        btnContainer.id = 'btn-cinema-mode-container';
        btnContainer.style.display = 'inline-flex';
        btnContainer.style.alignItems = 'center';

        const togglePageBtn = rightControls.querySelector('.toggle-player-page-button');
        if (togglePageBtn && togglePageBtn.parentElement === rightControls) {
            rightControls.insertBefore(btnContainer, togglePageBtn);
        } else {
            rightControls.appendChild(btnContainer);
        }
        setTarget(btnContainer);
    }), []);

    if (!target) {
        return null;
    }

    return ReactDOM.createPortal(
        <>
            {pipSupported && onTogglePiP && (
                <button
                    id="btn-pip-mode"
                    className={isPiPOpen ? 'active' : ''}
                    title={isPiPOpen ? t('pipClose') : t('pipOpen')}
                    aria-label={isPiPOpen ? t('pipCloseAria') : t('pipOpenAria')}
                    aria-pressed={isPiPOpen}
                    onClick={onTogglePiP}
                >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z" />
                    </svg>
                </button>
            )}
            <button
                id="btn-cinema-mode"
                title={t('focusModeShortcutTitle')}
                aria-label={t('focusMode')}
                onClick={onClick}
            >
                <FocusIcon />
            </button>
        </>,
        target
    );
};

export default FocusButton;
