/**
 * CategoryPreferencesService - Preferências de visibilidade das categorias dinâmicas da Home
 */

import { normalizeSearchText } from './PlaylistFilterService';

export const HIDDEN_CATEGORIES_KEY = 'fmpHiddenCategories';

export const getCategoryKey = (label: string): string => normalizeSearchText(label);

export const toggleHiddenCategory = (hiddenKeys: string[], key: string): string[] => {
    const normalized = getCategoryKey(key);
    if (!normalized) return hiddenKeys;
    const exists = hiddenKeys.includes(normalized);
    if (exists) {
        return hiddenKeys.filter((item) => item !== normalized);
    }
    return [...new Set([...hiddenKeys, normalized])];
};

export const filterVisibleCategories = <T extends { label: string }>(
    categories: T[],
    hiddenKeys: ReadonlySet<string>
): T[] => {
    if (hiddenKeys.size === 0) return categories;
    return categories.filter((category) => !hiddenKeys.has(getCategoryKey(category.label)));
};

const getArea = (): chrome.storage.LocalStorageArea | null => {
    try {
        return typeof chrome !== 'undefined' && chrome.storage?.local ? chrome.storage.local : null;
    } catch {
        return null;
    }
};

const sanitizeKeys = (raw: unknown): string[] => {
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of raw) {
        if (typeof item !== 'string') continue;
        const normalized = getCategoryKey(item);
        if (normalized && !seen.has(normalized)) {
            seen.add(normalized);
            result.push(normalized);
        }
    }
    return result;
};

export const loadHiddenCategories = (): Promise<string[]> =>
    new Promise((resolve) => {
        const area = getArea();
        if (!area) {
            resolve([]);
            return;
        }
        try {
            area.get([HIDDEN_CATEGORIES_KEY], (result) => {
                if (chrome.runtime.lastError) {
                    resolve([]);
                    return;
                }
                resolve(sanitizeKeys(result?.[HIDDEN_CATEGORIES_KEY]));
            });
        } catch {
            resolve([]);
        }
    });

export const saveHiddenCategories = (keys: string[]): Promise<void> =>
    new Promise((resolve) => {
        const area = getArea();
        if (!area) {
            resolve();
            return;
        }
        const cleaned = sanitizeKeys(keys);
        try {
            area.set({ [HIDDEN_CATEGORIES_KEY]: cleaned }, () => {
                void chrome.runtime.lastError;
                resolve();
            });
        } catch {
            resolve();
        }
    });

export const onHiddenCategoriesChange = (listener: (keys: string[]) => void): (() => void) => {
    const handler = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
        if (areaName === 'local' && changes[HIDDEN_CATEGORIES_KEY]) {
            listener(sanitizeKeys(changes[HIDDEN_CATEGORIES_KEY].newValue));
        }
    };

    try {
        chrome.storage.onChanged.addListener(handler);
    } catch {
        return () => undefined;
    }

    return () => {
        try {
            chrome.storage.onChanged.removeListener(handler);
        } catch {
            // Contexto invalidado
        }
    };
};
