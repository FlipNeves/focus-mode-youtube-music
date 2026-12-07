import React from 'react';
import ReactDOM from 'react-dom';
import { SELECTORS } from '../../constants';
import { watchDom } from '../../services/DomWatcher';
import { useI18n } from '../../hooks/useI18n';
import FocusIcon from './FocusIcon';

interface FocusButtonProps {
    onClick: () => void;
}

const FocusButton: React.FC<FocusButtonProps> = ({ onClick }) => {
    const { t } = useI18n();
    const [target, setTarget] = React.useState<Element | null>(null);

    // Se a SPA do YTM recriar a barra de controles, o container é recriado
    // e o portal volta a renderizar.
    React.useEffect(() => watchDom(() => {
        const existing = document.getElementById('btn-cinema-mode-container');
        if (existing?.isConnected) return;

        const rightControls = document.querySelector(SELECTORS.RIGHT_CONTROLS);
        if (!rightControls) return;

        const btnContainer = document.createElement('div');
        btnContainer.id = 'btn-cinema-mode-container';
        rightControls.prepend(btnContainer);
        setTarget(btnContainer);
    }), []);

    if (!target) {
        return null;
    }

    return ReactDOM.createPortal(
        <button id="btn-cinema-mode" title={t('focusMode')} aria-label={t('focusMode')} onClick={onClick}>
            <FocusIcon />
        </button>,
        target
    );
};

export default FocusButton;
