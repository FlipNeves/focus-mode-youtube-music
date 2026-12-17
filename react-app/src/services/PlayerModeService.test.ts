import { describe, it, expect } from 'vitest';
import { SELECTORS } from '../constants';
import { nextRepeatMode, parseRepeatMode, readRepeatModeFromDom } from './PlayerModeService';

describe('parseRepeatMode', () => {
    it('interpreta NONE, ALL e ONE sem diferenciar maiúsculas/espaços', () => {
        expect(parseRepeatMode('NONE')).toBe('off');
        expect(parseRepeatMode('ALL')).toBe('all');
        expect(parseRepeatMode('ONE')).toBe('one');
        expect(parseRepeatMode('  one ')).toBe('one');
        expect(parseRepeatMode('all')).toBe('all');
    });

    it('usa o atributo icon como fallback para repeat_one', () => {
        expect(parseRepeatMode(null, 'yt-icons:repeat_one')).toBe('one');
        expect(parseRepeatMode(undefined, 'yt-icons:repeat-one')).toBe('one');
        expect(parseRepeatMode(null, 'yt-icons:repeat')).toBe('off');
    });

    it('retorna off quando nenhum sinal está presente', () => {
        expect(parseRepeatMode(null, null)).toBe('off');
        expect(parseRepeatMode('')).toBe('off');
    });
});

describe('readRepeatModeFromDom', () => {
    it('lê repeat-mode da player bar ou icon do botão de repetir', () => {
        const fakeRoot = {
            querySelector: (selector: string) => {
                if (selector === SELECTORS.PLAYER_BAR) {
                    return { getAttribute: (name: string) => (name === 'repeat-mode' ? 'ALL' : null) } as Element;
                }
                return null;
            },
        };
        expect(readRepeatModeFromDom(fakeRoot)).toBe('all');

        const fallbackRoot = {
            querySelector: (selector: string) => {
                if (selector === SELECTORS.REPEAT_BUTTON) {
                    return { getAttribute: (name: string) => (name === 'icon' ? 'yt-icons:repeat_one' : null) } as Element;
                }
                return null;
            },
        };
        expect(readRepeatModeFromDom(fallbackRoot)).toBe('one');
        expect(readRepeatModeFromDom({ querySelector: () => null })).toBe('off');
    });
});

describe('nextRepeatMode', () => {
    it('cicla off -> all -> one -> off', () => {
        expect(nextRepeatMode('off')).toBe('all');
        expect(nextRepeatMode('all')).toBe('one');
        expect(nextRepeatMode('one')).toBe('off');
    });
});
