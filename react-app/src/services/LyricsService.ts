/**
 * LyricsService - Lyrics fetching and caching
 *
 * Single Responsibility: Fetch, parse, and cache lyrics from lrclib.net
 */

import type { LyricLine, LyricsResult, LyricsApiResponse, LyricsSearchCandidate } from '../types';
import { LIMITS } from '../constants';

/** Patterns to remove from song titles for better API matching */
const PATTERNS_TO_REMOVE = [
    /\s*\(Official\s*(Music\s*)?Video\)/gi,
    /\s*\(Official\s*Audio\)/gi,
    /\s*\(Lyric\s*Video\)/gi,
    /\s*\(Lyrics?\)/gi,
    /\s*\(Visualizer\)/gi,
    /\s*\(Audio\)/gi,
    /\s*\(Clipe\s*Oficial\)/gi,
    /\s*\(V[ií]deo\s*Oficial\)/gi,
    /\s*\([AÁ]udio\s*Oficial\)/gi,
    /\s*\(Ao\s*Vivo[^)]*\)/gi,
    /\s*\(Live[^)]*\)/gi,
    /\s*\(Ac[úu]stico[^)]*\)/gi,
    /\s*\(Acoustic[^)]*\)/gi,
    /\s*\(Unplugged[^)]*\)/gi,
    /\s*\(DVD[^)]*\)/gi,
    /\s*\((?:feat|ft|part)\.?\s+[^)]+\)/gi,
    /\s*\(HD\)/gi,
    /\s*\(HQ\)/gi,
    /\s*\(\d{4}\s*Remaster(ed)?\)/gi,
    /\s*-\s*Remaster(ed)?(\s*\d{4})?/gi,
    /\s*-\s*(?:Ao\s*Vivo|Live|Ac[úu]stico|Acoustic|Radio\s*Edit)\b.*$/gi,
    /\s*\[Official\s*(Music\s*)?Video\]/gi,
    /\s*\[Official\s*Audio\]/gi,
    /\s*\[Lyric\s*Video\]/gi,
    /\s*\[Lyrics?\]/gi,
    /\s*\[Ao\s*Vivo[^\]]*\]/gi,
    /\s*\[Live[^\]]*\]/gi,
    /\s*\[Clipe\s*Oficial\]/gi,
    /\s*\[V[ií]deo\s*Oficial\]/gi,
    /\s*\[(?:feat|ft|part)\.?\s+[^\]]+\]/gi,
    /\s*\[Prod\.?\s+[^\]]+\]/gi,
    /\s*\[Explicit\]/gi,
    /\s*\[(?:4K|HD|HQ)\]/gi,
    /\s*\(Explicit\)/gi,
    /\s*\(Clean\)/gi,
];

/** Lyrics cache to avoid redundant API calls */
const lyricsCache = new Map<string, LyricsResult>();

/**
 * Normalize song title by removing common suffixes
 */
export const normalizeTitle = (title: string): string => {
    let normalized = title;
    for (const pattern of PATTERNS_TO_REMOVE) {
        normalized = normalized.replace(pattern, '');
    }
    return normalized.trim();
};

/**
 * Normalize artist name by extracting primary artist
 */
export const normalizeArtist = (artist: string): string => {
    return artist
        .split(/[,&]|\s+feat\.?\s+|\s+ft\.?\s+|\s+with\s+|\s+e\s+/i)[0]
        .replace(/\s*-\s*Topic$/i, '')
        .trim();
};

/** [mm:ss], [mm:ss.x], [mm:ss.xx] ou [mm:ss.xxx] (também com ':' antes da fração) */
const LRC_TIMESTAMP = /\[(\d+):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

/**
 * Parse LRC format lyrics into structured data.
 * A fração vale pelo número de dígitos (".5" = 0,5 s; ".345" = 0,345 s) e uma
 * linha pode ter vários tempos (refrões repetidos).
 */
export const parseLRC = (lrc: string): LyricLine[] => {
    const lines: LyricLine[] = [];

    for (const rawLine of lrc.split(/\r?\n/)) {
        const stamps = [...rawLine.matchAll(LRC_TIMESTAMP)];
        if (stamps.length === 0) continue;

        const text = rawLine.replace(LRC_TIMESTAMP, '').trim();
        if (!text) continue;

        for (const [, minutes, seconds, fraction = ''] of stamps) {
            const fractionSeconds = fraction ? parseInt(fraction, 10) / 10 ** fraction.length : 0;
            lines.push({ time: parseInt(minutes, 10) * 60 + parseInt(seconds, 10) + fractionSeconds, text });
        }
    }

    return lines.sort((a, b) => a.time - b.time);
};

/**
 * Generate cache key for a song
 */
const getCacheKey = (title: string, artist: string): string => {
    return `${title}-${artist}`;
};

/**
 * Resultado de uma consulta ao lrclib: "missing" é resposta definitiva (pode
 * ir para o cache); "error" é falha de rede/servidor (não pode).
 */
type Lookup =
    | { status: 'found'; data: LyricsApiResponse }
    | { status: 'missing' }
    | { status: 'timeout' }
    | { status: 'error' };

/** Falha de rede/servidor ao buscar a letra (nada foi guardado no cache) */
export class LyricsUnavailableError extends Error {
    constructor() {
        super('Lyrics service unavailable');
        this.name = 'LyricsUnavailableError';
    }
}

const hasValidSyncedLyrics = (data: LyricsApiResponse | null | undefined): boolean =>
    Boolean(data?.syncedLyrics && parseLRC(data.syncedLyrics).length > 0);

const hasUsableLyrics = (data: LyricsApiResponse | null | undefined): data is LyricsApiResponse =>
    Boolean(data && (hasValidSyncedLyrics(data) || data.plainLyrics?.trim()));

export const LYRICS_REQUEST_TIMEOUT_MS = 8_000;
export const LYRICS_TOTAL_TIMEOUT_MS = 12_000;

type FetchJsonOutcome =
    | { kind: 'ok'; status: number; data: unknown }
    | { kind: 'not_found' }
    | { kind: 'http_error'; status: number }
    | { kind: 'timeout' }
    | { kind: 'network_error' };

const fetchJsonWithTimeout = async (
    url: string,
    signal?: AbortSignal,
    timeoutMs = LYRICS_REQUEST_TIMEOUT_MS
): Promise<FetchJsonOutcome> => {
    if (signal?.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | null = null;
    let timedOut = false;

    let rejectDeadline!: (reason: unknown) => void;
    const deadlinePromise = new Promise<never>((_resolve, reject) => {
        rejectDeadline = reject;
    });

    const onParentAbort = () => {
        const err = new DOMException('Aborted', 'AbortError');
        controller.abort(err);
        rejectDeadline(err);
    };

    signal?.addEventListener('abort', onParentAbort, { once: true });

    const effectiveTimeout = Math.max(100, timeoutMs);
    timer = setTimeout(() => {
        timedOut = true;
        const err = new DOMException('Timeout', 'TimeoutError');
        controller.abort(err);
        rejectDeadline(err);
    }, effectiveTimeout);

    const requestPromise = (async (): Promise<FetchJsonOutcome> => {
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 404) return { kind: 'not_found' };
        if (!response.ok) return { kind: 'http_error', status: response.status };
        const data: unknown = await response.json();
        return { kind: 'ok', status: response.status, data };
    })();

    // Evita unhandled rejection caso o deadline vença antes de requestPromise liquidar
    requestPromise.catch(() => undefined);

    try {
        return await Promise.race([requestPromise, deadlinePromise]);
    } catch (err) {
        if (signal?.aborted) {
            throw new DOMException('Aborted', 'AbortError');
        }
        if (timedOut || (err instanceof DOMException && err.name === 'TimeoutError')) {
            return { kind: 'timeout' };
        }
        return { kind: 'network_error' };
    } finally {
        if (timer !== null) clearTimeout(timer);
        signal?.removeEventListener('abort', onParentAbort);
    }
};

/**
 * Fallback para letra nativa exibida pelo próprio YouTube Music na aba Letras
 * quando o LRCLIB não retorna correspondência.
 */
export const readNativeYtmLyrics = (root?: Pick<ParentNode, 'querySelectorAll'>): string | null => {
    const scope = root ?? (typeof document !== 'undefined' ? document : null);
    if (!scope) return null;

    const nodes = scope.querySelectorAll(
        'ytmusic-player-page ytmusic-description-shelf-renderer yt-formatted-string.description, ytmusic-section-list-renderer ytmusic-description-shelf-renderer .description'
    );

    for (const node of Array.from(nodes)) {
        const text = node.textContent?.trim();
        if (text && text.length >= 30 && (text.match(/\n/g)?.length ?? 0) >= 2) {
            return text;
        }
    }
    return null;
};

/**
 * Try to fetch lyrics using the /api/get endpoint
 */
const tryGetEndpoint = async (
    trackName: string,
    artistName: string,
    duration: number | undefined,
    signal: AbortSignal,
    timeoutMs = LYRICS_REQUEST_TIMEOUT_MS
): Promise<Lookup> => {
    let url = `https://lrclib.net/api/get?track_name=${encodeURIComponent(trackName)}&artist_name=${encodeURIComponent(artistName)}`;

    if (duration && duration > 0) {
        url += `&duration=${Math.round(duration)}`;
    }

    const outcome = await fetchJsonWithTimeout(url, signal, timeoutMs);
    if (outcome.kind === 'not_found') return { status: 'missing' };
    if (outcome.kind === 'timeout') return { status: 'timeout' };
    if (outcome.kind === 'http_error' || outcome.kind === 'network_error') return { status: 'error' };

    const data = outcome.data as LyricsApiResponse;
    return hasUsableLyrics(data) ? { status: 'found', data } : { status: 'missing' };
};

/**
 * Try to fetch lyrics using the /api/search endpoint (fallback)
 */
const trySearchEndpoint = async (
    trackName: string,
    artistName: string,
    duration: number | undefined,
    signal: AbortSignal,
    timeoutMs = LYRICS_REQUEST_TIMEOUT_MS
): Promise<Lookup> => {
    const url = `https://lrclib.net/api/search?track_name=${encodeURIComponent(trackName)}&artist_name=${encodeURIComponent(artistName)}`;

    const outcome = await fetchJsonWithTimeout(url, signal, timeoutMs);
    if (outcome.kind === 'not_found') return { status: 'missing' };
    if (outcome.kind === 'timeout') return { status: 'timeout' };
    if (outcome.kind === 'http_error' || outcome.kind === 'network_error') return { status: 'error' };

    const results = outcome.data;
    if (!Array.isArray(results)) return { status: 'missing' };

    const usable = (results as LyricsApiResponse[]).filter(hasUsableLyrics);
    if (usable.length === 0) return { status: 'missing' };

    const hasTargetDuration = typeof duration === 'number' && duration > 0;
    const ranked = usable
        .map((item, index) => ({
            item,
            index,
            hasSynced: hasValidSyncedLyrics(item),
            durationDiff:
                hasTargetDuration && typeof item.duration === 'number' && item.duration > 0
                    ? Math.abs(item.duration - duration)
                    : Number.POSITIVE_INFINITY,
        }))
        .sort((a, b) => {
            if (a.hasSynced !== b.hasSynced) return Number(b.hasSynced) - Number(a.hasSynced);
            if (a.durationDiff !== b.durationDiff) return a.durationDiff - b.durationDiff;
            return a.index - b.index;
        });

    return { status: 'found', data: ranked[0].item };
};

/**
 * Fetch lyrics for a song
 * Attempts /api/get first, then falls back to /api/search.
 * Results are cached to avoid redundant API calls; network/server failures
 * are not — they throw LyricsUnavailableError, so the next attempt retries.
 */
export const fetchLyrics = async (
    title: string,
    artist: string,
    duration?: number,
    signal?: AbortSignal
): Promise<LyricsResult> => {
    const cacheKey = getCacheKey(title, artist);

    if (lyricsCache.has(cacheKey)) {
        return lyricsCache.get(cacheKey)!;
    }

    const cleanTitle = normalizeTitle(title) || title.trim();
    const cleanArtist = normalizeArtist(artist) || artist.trim();
    const abortSignal = signal || new AbortController().signal;
    const deadline = Date.now() + LYRICS_TOTAL_TIMEOUT_MS;

    let lookup = await tryGetEndpoint(cleanTitle, cleanArtist, duration, abortSignal, LYRICS_REQUEST_TIMEOUT_MS);

    if (lookup.status !== 'found' && lookup.status !== 'timeout' && !abortSignal.aborted) {
        const remainingMs = deadline - Date.now();
        if (remainingMs > 1000) {
            lookup = await trySearchEndpoint(
                cleanTitle,
                cleanArtist,
                duration,
                abortSignal,
                Math.min(LYRICS_REQUEST_TIMEOUT_MS, remainingMs)
            );
        }
    }

    if (abortSignal.aborted) {
        throw new DOMException('Aborted', 'AbortError');
    }

    if (lookup.status === 'error' || lookup.status === 'timeout') {
        throw new LyricsUnavailableError();
    }

    const data = lookup.status === 'found' ? lookup.data : null;
    const parsedSynced = data?.syncedLyrics ? parseLRC(data.syncedLyrics) : [];
    const cleanPlain = data?.plainLyrics?.trim() || null;
    let result: LyricsResult;

    if (parsedSynced.length > 0) {
        result = { syncedLyrics: parsedSynced, plainLyrics: null };
    } else if (cleanPlain) {
        result = { syncedLyrics: [], plainLyrics: cleanPlain };
    } else {
        const nativeLyrics = readNativeYtmLyrics();
        result = nativeLyrics
            ? { syncedLyrics: [], plainLyrics: nativeLyrics }
            : { syncedLyrics: [], plainLyrics: null };
    }

    setCachedLyrics(title, artist, result);
    return result;
};

/**
 * Busca candidatos de letra no LRCLIB para seleção manual pelo usuário
 */
export const searchLyricsCandidates = async (
    trackName: string,
    artistName: string,
    signal?: AbortSignal
): Promise<LyricsSearchCandidate[]> => {
    const cleanTrack = trackName.trim();
    const cleanArtist = artistName.trim();
    if (!cleanTrack) return [];

    const url = cleanArtist
        ? `https://lrclib.net/api/search?track_name=${encodeURIComponent(cleanTrack)}&artist_name=${encodeURIComponent(cleanArtist)}`
        : `https://lrclib.net/api/search?q=${encodeURIComponent(cleanTrack)}`;

    const outcome = await fetchJsonWithTimeout(url, signal, LYRICS_REQUEST_TIMEOUT_MS);
    if (outcome.kind === 'not_found') return [];
    if (outcome.kind !== 'ok') {
        throw new LyricsUnavailableError();
    }

    const raw = outcome.data;
    if (!Array.isArray(raw)) return [];

    return (raw as LyricsApiResponse[])
        .filter(hasUsableLyrics)
        .map((item, index) => {
            const syncedLyrics = item.syncedLyrics ? parseLRC(item.syncedLyrics) : [];
            const hasSynced = syncedLyrics.length > 0;
            return {
                id: String(item.id ?? `${item.trackName ?? cleanTrack}-${index}`),
                trackName: item.trackName || cleanTrack,
                artistName: item.artistName || cleanArtist,
                duration: item.duration,
                hasSynced,
                syncedLyrics,
                plainLyrics: item.plainLyrics ?? null,
            };
        })
        .sort((a, b) => Number(b.hasSynced) - Number(a.hasSynced))
        .slice(0, 8);
};

/**
 * Grava ou substitui manualmente a letra em cache para uma faixa
 */
export const setCachedLyrics = (title: string, artist: string, result: LyricsResult): void => {
    const cacheKey = getCacheKey(title, artist);
    if (lyricsCache.has(cacheKey)) {
        lyricsCache.delete(cacheKey);
    } else if (lyricsCache.size >= LIMITS.MAX_LYRICS_CACHE) {
        const firstKey = lyricsCache.keys().next().value;
        if (firstKey) lyricsCache.delete(firstKey);
    }
    lyricsCache.set(cacheKey, result);
};

/**
 * Clear the lyrics cache
 */
export const clearCache = (): void => {
    lyricsCache.clear();
};

/**
 * Check if lyrics are available in cache
 */
export const isInCache = (title: string, artist: string): boolean => {
    return lyricsCache.has(getCacheKey(title, artist));
};

export interface CenteredScrollParams {
    containerScrollTop: number;
    containerTop: number;
    containerClientHeight: number;
    containerScrollHeight: number;
    lineTop: number;
    lineHeight: number;
}

/**
 * Computes the clamped scrollTop to center a lyric line strictly inside its
 * own scroll container, avoiding ancestor scrolling from Element.scrollIntoView.
 */
export const computeCenteredScrollTop = ({
    containerScrollTop,
    containerTop,
    containerClientHeight,
    containerScrollHeight,
    lineTop,
    lineHeight,
}: CenteredScrollParams): number => {
    const maxScrollTop = Math.max(0, containerScrollHeight - containerClientHeight);
    if (maxScrollTop === 0) return 0;
    const target =
        containerScrollTop +
        (lineTop - containerTop) -
        containerClientHeight / 2 +
        lineHeight / 2;
    return Math.max(0, Math.min(target, maxScrollTop));
};
