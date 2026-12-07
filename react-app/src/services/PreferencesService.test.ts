import { describe, it, expect, vi, afterEach } from 'vitest';
import { DEFAULT_PREFERENCES, loadPreferences, mergePreferences, savePreferences } from './PreferencesService';
import { createChromeMock } from '../background/chromeMock';

describe('mergePreferences', () => {
    it('completa o que falta com os padrões', () => {
        expect(mergePreferences({ autoOpenFocus: true })).toEqual({ ...DEFAULT_PREFERENCES, autoOpenFocus: true });
    });

    it('descarta valores inválidos e chaves desconhecidas', () => {
        const merged = mergePreferences({ collapseSidebar: 'sim', reopenOnStartup: 1, language: 'fr', extra: true });
        expect(merged).toEqual(DEFAULT_PREFERENCES);
        expect(merged).not.toHaveProperty('extra');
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
