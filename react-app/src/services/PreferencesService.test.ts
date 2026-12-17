import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    DEFAULT_PREFERENCES,
    loadPreferences,
    mergePreferences,
    savePreferences,
} from './PreferencesService';
import { createChromeMock } from '../background/chromeMock';

describe('mergePreferences', () => {
    it('completa o que falta com os padrões', () => {
        expect(mergePreferences({ autoOpenFocus: true })).toEqual({ ...DEFAULT_PREFERENCES, autoOpenFocus: true });
    });

    it('descarta valores inválidos e chaves desconhecidas', () => {
        const merged = mergePreferences({
            collapseSidebar: 'sim',
            reopenOnStartup: 1,
            showClock: 'yes',
            lyricsFontSize: 'xl',
            incomingLinkAction: 'ignore',
            visualPreset: 'neon',
            pageBackdrop: 'video',
            floatingPlayerBar: 'yes',
            enhancedCards: 1,
            screenEffects: 'on',
            hidePodcasts: 'no',
            compactCategories: 'yes',
            earlyTransitionSeconds: -1,
            language: 'fr',
            extra: true,
        });
        expect(merged).toEqual(DEFAULT_PREFERENCES);
        expect(merged).not.toHaveProperty('extra');
        expect(mergePreferences({ earlyTransitionSeconds: 30 }).earlyTransitionSeconds).toBe(0);
        expect(mergePreferences({ earlyTransitionSeconds: '5' }).earlyTransitionSeconds).toBe(0);
        expect(mergePreferences({ earlyTransitionSeconds: 2.5 }).earlyTransitionSeconds).toBe(0);
    });

    it('aceita novas preferências válidas (backdrop global, floating bar, cards, effects, podcasts)', () => {
        const merged = mergePreferences({
            showClock: true,
            lyricsFontSize: 'lg',
            incomingLinkAction: 'queue',
            focusBackdropStyle: 'oled',
            pageBackdrop: 'cover',
            floatingPlayerBar: false,
            enhancedCards: false,
            screenEffects: false,
            quickPlayNext: false,
            cleanHome: false,
            hidePodcasts: true,
            compactCategories: false,
            earlyTransitionSeconds: 5,
        });
        expect(merged.showClock).toBe(true);
        expect(merged.lyricsFontSize).toBe('lg');
        expect(merged.incomingLinkAction).toBe('queue');
        expect(merged.focusBackdropStyle).toBe('oled');
        expect(merged.pageBackdrop).toBe('cover');
        expect(merged.floatingPlayerBar).toBe(false);
        expect(merged.enhancedCards).toBe(false);
        expect(merged.screenEffects).toBe(false);
        expect(merged.quickPlayNext).toBe(false);
        expect(merged.cleanHome).toBe(false);
        expect(merged.hidePodcasts).toBe(true);
        expect(merged.compactCategories).toBe(false);
        expect(merged.earlyTransitionSeconds).toBe(5);
        expect(mergePreferences({ earlyTransitionSeconds: 12 }).earlyTransitionSeconds).toBe(12);
        expect(merged).not.toHaveProperty('visualPreset');
    });

    it('aceita idiomas suportados', () => {
        expect(mergePreferences({ language: 'en' }).language).toBe('en');
        expect(mergePreferences({ language: 'pt-BR' }).language).toBe('pt-BR');
        expect(mergePreferences({ language: 'auto' }).language).toBe('auto');
    });

    it('usa os padrões quando não há nada salvo', () => {
        expect(mergePreferences(undefined)).toEqual(DEFAULT_PREFERENCES);
        expect(mergePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    });
});

describe('loadPreferences', () => {
    it('cai nos padrões fora da extensão (sem chrome.storage)', async () => {
        await expect(loadPreferences()).resolves.toEqual(DEFAULT_PREFERENCES);
    });
});

describe('savePreferences', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('serializa atualizações concorrentes sem sobrescrever patches anteriores', async () => {
        const mock = createChromeMock();
        vi.stubGlobal('chrome', mock.chrome);

        await Promise.all([
            savePreferences({ autoOpenFocus: true }),
            savePreferences({ language: 'en' }),
        ]);

        const final = await loadPreferences();
        expect(final.autoOpenFocus).toBe(true);
        expect(final.language).toBe('en');
    });
});
