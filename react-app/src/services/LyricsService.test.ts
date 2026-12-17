import { describe, it, expect, vi, afterEach } from 'vitest';
import {
    clearCache,
    computeCenteredScrollTop,
    fetchLyrics,
    isInCache,
    LYRICS_REQUEST_TIMEOUT_MS,
    LyricsUnavailableError,
    normalizeArtist,
    normalizeTitle,
    parseLRC,
    readNativeYtmLyrics,
    searchLyricsCandidates,
    setCachedLyrics,
} from './LyricsService';

describe('parseLRC', () => {
    it('converte linhas LRC em objetos ordenados por tempo', () => {
        const lrc = '[00:12.50]Primeira linha\n[00:05.00]Linha anterior\n[01:00.25]Última linha';
        const result = parseLRC(lrc);

        expect(result).toHaveLength(3);
        expect(result[0]).toEqual({ time: 5, text: 'Linha anterior' });
        expect(result[1]).toEqual({ time: 12.5, text: 'Primeira linha' });
        expect(result[2]).toEqual({ time: 60.25, text: 'Última linha' });
    });

    it('lê milissegundos com 3 dígitos (antes ficavam segundos atrasados)', () => {
        const [line] = parseLRC('[00:12.345]Linha');
        expect(line.time).toBeCloseTo(12.345);
    });

    it('lê frações de 1 dígito e tempos sem fração', () => {
        const result = parseLRC('[00:03.5]Meio\n[00:07]Inteiro');
        expect(result.map((l) => l.time)).toEqual([3.5, 7]);
    });

    it('repete a linha para cada tempo quando há vários (refrão)', () => {
        const result = parseLRC('[00:10.00][01:10.00]Refrão');
        expect(result).toEqual([
            { time: 10, text: 'Refrão' },
            { time: 70, text: 'Refrão' },
        ]);
    });

    it('aceita quebras de linha CRLF', () => {
        expect(parseLRC('[00:01.00]A\r\n[00:02.00]B').map((l) => l.text)).toEqual(['A', 'B']);
    });

    it('ignora linhas sem timestamp, sem texto e metadados', () => {
        const lrc = 'sem timestamp\n[ar:Artista]\n[00:10.00]\n[00:20.00]Com texto';
        const result = parseLRC(lrc);

        expect(result).toHaveLength(1);
        expect(result[0].text).toBe('Com texto');
    });

    it('retorna lista vazia para entrada vazia', () => {
        expect(parseLRC('')).toEqual([]);
    });
});

describe('fetchLyrics', () => {
    afterEach(() => {
        clearCache();
        vi.unstubAllGlobals();
    });

    const response = (status: number, body: unknown) =>
        Promise.resolve({ ok: status >= 200 && status < 300, status, json: () => Promise.resolve(body) });

    it('não guarda falha de rede como "sem letra" e tenta de novo depois', async () => {
        const fetchMock = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
        vi.stubGlobal('fetch', fetchMock);

        await expect(fetchLyrics('Música', 'Artista')).rejects.toBeInstanceOf(LyricsUnavailableError);
        expect(isInCache('Música', 'Artista')).toBe(false);

        fetchMock.mockImplementation(() => response(200, { syncedLyrics: '[00:01.00]Oi' }) as never);
        const result = await fetchLyrics('Música', 'Artista');
        expect(result.syncedLyrics).toEqual([{ time: 1, text: 'Oi' }]);
    });

    it('guarda "sem letra" quando o serviço responde que não existe', async () => {
        const fetchMock = vi.fn((url: string) =>
            (url.includes('/api/get') ? response(404, {}) : response(200, [])) as never);
        vi.stubGlobal('fetch', fetchMock);

        const result = await fetchLyrics('Instrumental', 'Artista');
        expect(result).toEqual({ syncedLyrics: [], plainLyrics: null });
        expect(isInCache('Instrumental', 'Artista')).toBe(true);
    });

    it('trata erro do servidor (5xx) como falha temporária', async () => {
        vi.stubGlobal('fetch', vi.fn(() => response(503, {}) as never));

        await expect(fetchLyrics('Música', 'Artista')).rejects.toBeInstanceOf(LyricsUnavailableError);
        expect(isInCache('Música', 'Artista')).toBe(false);
    });

    it('cai para a busca e prefere resultados sincronizados', async () => {
        vi.stubGlobal('fetch', vi.fn((url: string) =>
            (url.includes('/api/get')
                ? response(404, {})
                : response(200, [{ plainLyrics: 'só texto' }, { syncedLyrics: '[00:02.00]Sincronizada' }])) as never));

        const result = await fetchLyrics('Música', 'Artista');
        expect(result.syncedLyrics).toEqual([{ time: 2, text: 'Sincronizada' }]);
    });

    it('ignora syncedLyrics inválido/vazio e escolhe candidato válido mais próximo da duração', async () => {
        vi.stubGlobal('fetch', vi.fn((url: string) =>
            (url.includes('/api/get')
                ? response(404, {})
                : response(200, [
                    { syncedLyrics: '[ar:Godsmack]\n[00:10.00]   ', duration: 274 },
                    { syncedLyrics: '[00:05.00]Versão curta', duration: 180 },
                    { syncedLyrics: '[00:08.00]Serenity certa', duration: 274 },
                ])) as never));

        const result = await fetchLyrics('Serenity', 'Godsmack', 275);
        expect(result.syncedLyrics).toEqual([{ time: 8, text: 'Serenity certa' }]);
    });

    it('lança LyricsUnavailableError quando a requisição excede o timeout sem guardar cache', async () => {
        vi.useFakeTimers();
        try {
            vi.stubGlobal('fetch', vi.fn((_url: string, init?: { signal?: AbortSignal }) =>
                new Promise((_resolve, reject) => {
                    init?.signal?.addEventListener('abort', () => {
                        reject(new DOMException('Timeout', 'AbortError'));
                    }, { once: true });
                })) as never);

            const pending = fetchLyrics('Lenta', 'Artista');
            const expectation = expect(pending).rejects.toBeInstanceOf(LyricsUnavailableError);
            await vi.advanceTimersByTimeAsync(LYRICS_REQUEST_TIMEOUT_MS + 100);
            await expectation;
            expect(isInCache('Lenta', 'Artista')).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });

    it('lança LyricsUnavailableError quando response.json() trava após receber headers 200', async () => {
        vi.useFakeTimers();
        try {
            vi.stubGlobal('fetch', vi.fn(() =>
                Promise.resolve({
                    ok: true,
                    status: 200,
                    json: () => new Promise(() => undefined),
                })) as never);

            const pending = fetchLyrics('JsonTravado', 'Artista');
            const expectation = expect(pending).rejects.toBeInstanceOf(LyricsUnavailableError);
            await vi.advanceTimersByTimeAsync(LYRICS_REQUEST_TIMEOUT_MS + 100);
            await expectation;
            expect(isInCache('JsonTravado', 'Artista')).toBe(false);
        } finally {
            vi.useRealTimers();
        }
    });
});

describe('normalizeTitle', () => {
    it('remove sufixos comuns de vídeo e variações brasileiras', () => {
        expect(normalizeTitle('Song (Official Music Video)')).toBe('Song');
        expect(normalizeTitle('Song (Official Audio)')).toBe('Song');
        expect(normalizeTitle('Song (Lyrics)')).toBe('Song');
        expect(normalizeTitle('Song [Explicit]')).toBe('Song');
        expect(normalizeTitle('Song - Remastered 2011')).toBe('Song');
        expect(normalizeTitle('Evidências (Ao Vivo em Goiânia)')).toBe('Evidências');
        expect(normalizeTitle('Tempo Perdido (Acústico) [Clipe Oficial]')).toBe('Tempo Perdido');
        expect(normalizeTitle('Amor (feat. Convidado)')).toBe('Amor');
        expect(normalizeTitle('Faixa - Live at Arena')).toBe('Faixa');
    });

    it('mantém títulos sem sufixos', () => {
        expect(normalizeTitle('Bohemian Rhapsody')).toBe('Bohemian Rhapsody');
    });
});

describe('normalizeArtist', () => {
    it('extrai o artista principal', () => {
        expect(normalizeArtist('Artista A, Artista B')).toBe('Artista A');
        expect(normalizeArtist('Artista A feat. Artista B')).toBe('Artista A');
        expect(normalizeArtist('Artista A ft. Artista B')).toBe('Artista A');
        expect(normalizeArtist('Artista A & Artista B')).toBe('Artista A');
        expect(normalizeArtist('Artista A e Artista B')).toBe('Artista A');
        expect(normalizeArtist('Godsmack - Topic')).toBe('Godsmack');
    });

    it('mantém artista único', () => {
        expect(normalizeArtist('Djavan')).toBe('Djavan');
    });
});

describe('readNativeYtmLyrics, searchLyricsCandidates & setCachedLyrics', () => {
    afterEach(() => {
        clearCache();
        vi.unstubAllGlobals();
    });

    it('extrai letra nativa do YTM quando há múltiplas linhas e texto suficiente', () => {
        const fakeRoot = {
            querySelectorAll: () => [
                { textContent: 'Curta\ndemais' },
                { textContent: 'Primeira linha da letra\nSegunda linha da letra\nTerceira linha completa' },
            ] as unknown as NodeListOf<Element>,
        };
        expect(readNativeYtmLyrics(fakeRoot)).toBe(
            'Primeira linha da letra\nSegunda linha da letra\nTerceira linha completa'
        );
    });

    it('busca candidatos manualmente priorizando resultados sincronizados', async () => {
        vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
            ok: true,
            status: 200,
            json: () => Promise.resolve([
                { id: 1, trackName: 'Song', artistName: 'Artist', plainLyrics: 'Plain line' },
                { id: 2, trackName: 'Song', artistName: 'Artist', syncedLyrics: '[00:01.00]Synced line' },
            ]),
        }) as never));

        const results = await searchLyricsCandidates('Song', 'Artist');
        expect(results).toHaveLength(2);
        expect(results[0].hasSynced).toBe(true);
        expect(results[0].syncedLyrics).toEqual([{ time: 1, text: 'Synced line' }]);
    });

    it('lança LyricsUnavailableError em searchLyricsCandidates quando response.json() trava', async () => {
        vi.useFakeTimers();
        try {
            vi.stubGlobal('fetch', vi.fn(() => Promise.resolve({
                ok: true,
                status: 200,
                json: () => new Promise(() => undefined),
            })) as never);

            const pending = searchLyricsCandidates('Song', 'Artist');
            const expectation = expect(pending).rejects.toBeInstanceOf(LyricsUnavailableError);
            await vi.advanceTimersByTimeAsync(LYRICS_REQUEST_TIMEOUT_MS + 100);
            await expectation;
        } finally {
            vi.useRealTimers();
        }
    });

    it('permite atualizar manualmente o cache com setCachedLyrics', async () => {
        setCachedLyrics('Manual', 'Artist', { syncedLyrics: [{ time: 2, text: 'Manual' }], plainLyrics: null });
        expect(isInCache('Manual', 'Artist')).toBe(true);
        const result = await fetchLyrics('Manual', 'Artist');
        expect(result.syncedLyrics).toEqual([{ time: 2, text: 'Manual' }]);
    });
});

describe('computeCenteredScrollTop', () => {
    it('centraliza uma linha intermediária dentro do container', () => {
        const top = computeCenteredScrollTop({
            containerScrollTop: 100,
            containerTop: 200,
            containerClientHeight: 400,
            containerScrollHeight: 1200,
            lineTop: 480,
            lineHeight: 40,
        });
        expect(top).toBe(200);
    });

    it('limita linhas iniciais a 0 (nunca negativo)', () => {
        const top = computeCenteredScrollTop({
            containerScrollTop: 0,
            containerTop: 200,
            containerClientHeight: 400,
            containerScrollHeight: 1200,
            lineTop: 220,
            lineHeight: 30,
        });
        expect(top).toBe(0);
    });

    it('limita linhas finais a scrollHeight - clientHeight sem transbordar', () => {
        const top = computeCenteredScrollTop({
            containerScrollTop: 700,
            containerTop: 200,
            containerClientHeight: 400,
            containerScrollHeight: 1200,
            lineTop: 650,
            lineHeight: 40,
        });
        expect(top).toBe(800);
    });

    it('retorna 0 quando o conteúdo não excede o container', () => {
        const top = computeCenteredScrollTop({
            containerScrollTop: 0,
            containerTop: 100,
            containerClientHeight: 400,
            containerScrollHeight: 320,
            lineTop: 250,
            lineHeight: 30,
        });
        expect(top).toBe(0);
    });
});
