/**
 * PlayerModeService - Leitura e ciclo dos modos de repetição do YouTube Music
 */

import { SELECTORS } from '../constants';
import type { RepeatMode } from '../types';

/**
 * Converte o atributo `repeat-mode` da player bar (ou `icon` do botão como fallback)
 * para o tipo padronizado RepeatMode.
 */
export const parseRepeatMode = (
    repeatAttr: string | null | undefined,
    iconAttr?: string | null
): RepeatMode => {
    const normalized = repeatAttr?.toUpperCase().trim();
    if (normalized === 'ONE') return 'one';
    if (normalized === 'ALL') return 'all';
    if (normalized === 'NONE') return 'off';

    const icon = iconAttr?.toLowerCase() ?? '';
    if (icon.includes('repeat_one') || icon.includes('repeat-one')) {
        return 'one';
    }

    return 'off';
};

/** Lê o modo de repetição atual a partir do DOM do YouTube Music */
export const readRepeatModeFromDom = (root: Pick<ParentNode, 'querySelector'> = document): RepeatMode => {
    const playerBar = root.querySelector(SELECTORS.PLAYER_BAR);
    const repeatBtn = root.querySelector(SELECTORS.REPEAT_BUTTON);
    return parseRepeatMode(
        playerBar?.getAttribute('repeat-mode'),
        repeatBtn?.getAttribute('icon')
    );
};

/** Próximo estado no ciclo padrão do YTM: off -> all -> one -> off */
export const nextRepeatMode = (mode: RepeatMode): RepeatMode => {
    if (mode === 'off') return 'all';
    if (mode === 'all') return 'one';
    return 'off';
};
