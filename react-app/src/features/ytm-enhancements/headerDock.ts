import { SELECTORS } from '../../constants';

export const HEADER_DOCK_ID = 'fmp-header-tools-dock';

/**
 * Garante um container único e organizado na área direita da nav bar do YTM
 * (antes do Cast / avatar) para os botões da extensão (Busca rápida, Sessões, Ajustes).
 * Nunca faz fallback para .left-content para não espremer os botões junto às setas.
 */
export const ensureHeaderToolsDock = (): HTMLElement | null => {
    const rightContent = document.querySelector(SELECTORS.NAV_RIGHT);
    if (!rightContent) {
        return null;
    }

    const existing = document.getElementById(HEADER_DOCK_ID);
    if (existing?.isConnected) {
        if (existing.parentElement !== rightContent) {
            rightContent.prepend(existing);
        }
        return existing;
    }

    const dock = document.createElement('div');
    dock.id = HEADER_DOCK_ID;
    dock.className = 'fmp-header-tools-dock';
    rightContent.prepend(dock);
    return dock;
};
