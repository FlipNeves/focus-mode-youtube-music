import { describe, it, expect, vi, afterEach } from 'vitest';
import { createChromeMock } from '../background/chromeMock';
import {
    clampOffset,
    formatOffset,
    getLyricsTrackKey,
    loadLyricsOffset,
    pruneOffsetMap,
    saveLyricsOffset,
} from './LyricsOffsetService';

describe('LyricsOffsetService helpers', () => {
    it('normaliza a chave da faixa', () => {
        expect(getLyricsTrackKey(' Evidências ', ' Chitãozinho & Xororó ')).toBe('evidências|chitãozinho & xororó');
    });

    it('limita e arredonda o offset para múltiplos de 0.1s', () => {
        expect(clampOffset(0.5 + 0.5)).toBe(1);
        expect(clampOffset(-0.0001)).toBe(0);
        expect(clampOffset(25)).toBe(15);
        expect(clampOffset(-30)).toBe(-15);
        expect(clampOffset(Number.NaN)).toBe(0);
    });

    it('formata o offset com sinal explícito', () => {
        expect(formatOffset(0)).toBe('0.0s');
        expect(formatOffset(0.5)).toBe('+0.5s');
        expect(formatOffset(-1.5)).toBe('-1.5s');
    });

    it('mantém apenas as entradas mais recentes no pruneOffsetMap', () => {
        const input = { a: 0.5, b: 1, c: -0.5, d: 2 };
        expect(pruneOffsetMap(input, 2)).toEqual({ c: -0.5, d: 2 });
    });
});

describe('LyricsOffsetService storage', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('salva, lê e remove quando zerado no chrome.storage.local', async () => {
        const mock = createChromeMock();
        vi.stubGlobal('chrome', mock.chrome);

        await saveLyricsOffset('Música', 'Artista', 1.5);
        await expect(loadLyricsOffset('Música', 'Artista')).resolves.toBe(1.5);

        await saveLyricsOffset('Música', 'Artista', 0);
        await expect(loadLyricsOffset('Música', 'Artista')).resolves.toBe(0);
    });
});
