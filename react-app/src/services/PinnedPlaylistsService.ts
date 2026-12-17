/**
 * PinnedPlaylistsService - Playlists fixadas no menu rápido (chrome.storage.local)
 */

export const PINNED_PLAYLISTS_KEY = 'fmpPinnedPlaylists';

export const getPlaylistKey = (playlist: { href: string | null; title: string }): string =>
    playlist.href || playlist.title;

export const togglePinKey = (keys: string[], key: string): string[] =>
    keys.includes(key) ? keys.filter((item) => item !== key) : [...keys, key];

export const sortPlaylistsWithPins = <T extends { href: string | null; title: string }>(
    playlists: T[],
    pinnedKeys: ReadonlySet<string>
): T[] => {
    if (pinnedKeys.size === 0) return playlists;
    const pinned: T[] = [];
    const rest: T[] = [];
    for (const playlist of playlists) {
        if (pinnedKeys.has(getPlaylistKey(playlist))) {
            pinned.push(playlist);
        } else {
            rest.push(playlist);
        }
    }
    return [...pinned, ...rest];
};

const getArea = (): chrome.storage.LocalStorageArea | null => {
    try {
        return typeof chrome !== 'undefined' && chrome.storage?.local ? chrome.storage.local : null;
    } catch {
        return null;
    }
};

export const loadPinnedPlaylists = (): Promise<string[]> =>
    new Promise((resolve) => {
        const area = getArea();
        if (!area) {
            resolve([]);
            return;
        }
        try {
            area.get([PINNED_PLAYLISTS_KEY], (result) => {
                if (chrome.runtime.lastError) {
                    resolve([]);
                    return;
                }
                const raw = result?.[PINNED_PLAYLISTS_KEY];
                resolve(Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []);
            });
        } catch {
            resolve([]);
        }
    });

export const savePinnedPlaylists = (keys: string[]): Promise<void> =>
    new Promise((resolve) => {
        const area = getArea();
        if (!area) {
            resolve();
            return;
        }
        try {
            area.set({ [PINNED_PLAYLISTS_KEY]: keys }, () => {
                void chrome.runtime.lastError;
                resolve();
            });
        } catch {
            resolve();
        }
    });
