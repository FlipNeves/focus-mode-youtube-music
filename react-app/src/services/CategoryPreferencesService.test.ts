import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    filterVisibleCategories,
    getCategoryKey,
    loadHiddenCategories,
    saveHiddenCategories,
    toggleHiddenCategory,
} from './CategoryPreferencesService';
import { createChromeMock } from '../background/chromeMock';

describe('CategoryPreferencesService', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('normaliza chaves de categoria removendo acentos, espaços e maiúsculas', () => {
        expect(getCategoryKey('  Para ouvir no trânsito  ')).toBe('para ouvir no transito');
        expect(getCategoryKey('Festa')).toBe('festa');
        expect(getCategoryKey('   ')).toBe('');
    });

    it('alterna categorias ocultas ignorando chaves vazias e duplicadas', () => {
        const added = toggleHiddenCategory([], 'Festa');
        expect(added).toEqual(['festa']);

        const addedAgain = toggleHiddenCategory(added, 'Podcasts');
        expect(addedAgain).toEqual(['festa', 'podcasts']);

        const removed = toggleHiddenCategory(addedAgain, 'FESTA');
        expect(removed).toEqual(['podcasts']);

        expect(toggleHiddenCategory(removed, '   ')).toEqual(['podcasts']);
    });

    it('filtra categorias ocultas e mantém categorias dinâmicas novas visíveis', () => {
        const categories = [
            { label: 'Podcasts', id: 1 },
            { label: 'Para treinar', id: 2 },
            { label: 'Para ouvir no trânsito', id: 3 },
            { label: 'Foco', id: 4 },
        ];
        const hidden = new Set(['podcasts', 'para ouvir no transito']);
        const visible = filterVisibleCategories(categories, hidden);

        expect(visible).toEqual([
            { label: 'Para treinar', id: 2 },
            { label: 'Foco', id: 4 },
        ]);
    });

    it('retorna lista vazia quando chrome.storage não está disponível', async () => {
        await expect(loadHiddenCategories()).resolves.toEqual([]);
        await expect(saveHiddenCategories(['festa'])).resolves.toBeUndefined();
    });

    it('persiste e carrega categorias ocultas no chrome.storage.local', async () => {
        const mock = createChromeMock();
        vi.stubGlobal('chrome', mock.chrome);

        await saveHiddenCategories(['Festa', 'Para ouvir no trânsito', 'festa']);
        const loaded = await loadHiddenCategories();

        expect(loaded).toEqual(['festa', 'para ouvir no transito']);
    });
});
