import { describe, it, expect, afterEach } from 'vitest';
import {
    REVIEW_PROMPT_DISMISSED_KEY,
    loadReviewPromptDismissed,
    dismissReviewPrompt,
} from './ReviewPromptService';

describe('ReviewPromptService', () => {
    const originalChrome = (globalThis as { chrome?: unknown }).chrome;

    afterEach(() => {
        if (originalChrome === undefined) {
            delete (globalThis as { chrome?: unknown }).chrome;
        } else {
            (globalThis as { chrome?: unknown }).chrome = originalChrome;
        }
    });

    it('retorna false quando chrome.storage não está disponível', async () => {
        delete (globalThis as { chrome?: unknown }).chrome;
        expect(await loadReviewPromptDismissed()).toBe(false);
        await expect(dismissReviewPrompt()).resolves.toBeUndefined();
    });

    it('retorna false por padrão e persiste true após dismissReviewPrompt', async () => {
        const store: Record<string, unknown> = {};
        (globalThis as { chrome?: unknown }).chrome = {
            runtime: {},
            storage: {
                local: {
                    get: (_keys: string[], cb: (result: Record<string, unknown>) => void) => cb({ ...store }),
                    set: (patch: Record<string, unknown>, cb?: () => void) => {
                        Object.assign(store, patch);
                        cb?.();
                    },
                },
            },
        };

        expect(await loadReviewPromptDismissed()).toBe(false);
        await dismissReviewPrompt();
        expect(store[REVIEW_PROMPT_DISMISSED_KEY]).toBe(true);
        expect(await loadReviewPromptDismissed()).toBe(true);
    });

    it('retorna false com segurança se chrome.storage lançar erro', async () => {
        (globalThis as { chrome?: unknown }).chrome = {
            storage: {
                local: {
                    get: () => {
                        throw new Error('storage invalidated');
                    },
                    set: () => {
                        throw new Error('storage invalidated');
                    },
                },
            },
        };

        expect(await loadReviewPromptDismissed()).toBe(false);
        await expect(dismissReviewPrompt()).resolves.toBeUndefined();
    });
});
