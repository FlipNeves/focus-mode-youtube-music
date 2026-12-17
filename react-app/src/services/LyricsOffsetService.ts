/**
 * LyricsOffsetService - Ajuste de sincronia por faixa (chrome.storage.local)
 */

export const LYRICS_OFFSETS_KEY = 'fmpLyricsOffsets';
const MAX_OFFSET_ENTRIES = 200;
const MIN_OFFSET_S = -15;
const MAX_OFFSET_S = 15;

export const getLyricsTrackKey = (title: string, artist: string): string =>
    `${title.trim().toLowerCase()}|${artist.trim().toLowerCase()}`;

export const clampOffset = (seconds: number): number => {
    if (!Number.isFinite(seconds)) return 0;
    const clamped = Math.min(MAX_OFFSET_S, Math.max(MIN_OFFSET_S, seconds));
    const rounded = Math.round(clamped * 10) / 10;
    return rounded === 0 ? 0 : rounded;
};

export const formatOffset = (seconds: number): string => {
    const clean = clampOffset(seconds);
    if (clean === 0) return '0.0s';
    return `${clean > 0 ? '+' : ''}${clean.toFixed(1)}s`;
};

export const pruneOffsetMap = (
    map: Record<string, number>,
    maxEntries = MAX_OFFSET_ENTRIES
): Record<string, number> => {
    const entries = Object.entries(map);
    if (entries.length <= maxEntries) return { ...map };
    return Object.fromEntries(entries.slice(entries.length - maxEntries));
};

const getArea = (): chrome.storage.LocalStorageArea | null => {
    try {
        return typeof chrome !== 'undefined' && chrome.storage?.local ? chrome.storage.local : null;
    } catch {
        return null;
    }
};

const readAllOffsets = (): Promise<Record<string, number>> =>
    new Promise((resolve) => {
        const area = getArea();
        if (!area) {
            resolve({});
            return;
        }
        try {
            area.get([LYRICS_OFFSETS_KEY], (result) => {
                if (chrome.runtime.lastError) {
                    resolve({});
                    return;
                }
                const raw = result?.[LYRICS_OFFSETS_KEY];
                if (!raw || typeof raw !== 'object') {
                    resolve({});
                    return;
                }
                const cleaned: Record<string, number> = {};
                for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
                    if (typeof v === 'number' && Number.isFinite(v)) {
                        cleaned[k] = clampOffset(v);
                    }
                }
                resolve(cleaned);
            });
        } catch {
            resolve({});
        }
    });

export const loadLyricsOffset = async (title: string, artist: string): Promise<number> => {
    if (!title || !artist) return 0;
    const all = await readAllOffsets();
    return all[getLyricsTrackKey(title, artist)] ?? 0;
};

let offsetSaveQueue: Promise<void> = Promise.resolve();

export const saveLyricsOffset = (title: string, artist: string, offset: number): Promise<void> => {
    if (!title || !artist) return Promise.resolve();

    const run = offsetSaveQueue.then(async () => {
        const area = getArea();
        if (!area) return;

        const key = getLyricsTrackKey(title, artist);
        const all = await readAllOffsets();
        const nextOffset = clampOffset(offset);

        // Reinsere no fim para manter ordem LRU
        delete all[key];
        if (nextOffset !== 0) {
            all[key] = nextOffset;
        }

        const pruned = pruneOffsetMap(all, MAX_OFFSET_ENTRIES);

        await new Promise<void>((resolve) => {
            try {
                area.set({ [LYRICS_OFFSETS_KEY]: pruned }, () => {
                    void chrome.runtime.lastError;
                    resolve();
                });
            } catch {
                resolve();
            }
        });
    });

    offsetSaveQueue = run.catch(() => undefined);
    return run;
};
