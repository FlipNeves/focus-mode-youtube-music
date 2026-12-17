export const REVIEW_PROMPT_DISMISSED_KEY = 'fmpReviewPromptDismissed';

/** Lê do chrome.storage.local se o usuário já dispensou o convite de avaliação na loja */
export const loadReviewPromptDismissed = (): Promise<boolean> =>
    new Promise((resolve) => {
        try {
            if (typeof chrome === 'undefined' || !chrome.storage?.local) {
                resolve(false);
                return;
            }
            chrome.storage.local.get([REVIEW_PROMPT_DISMISSED_KEY], (result) => {
                if (chrome.runtime?.lastError) {
                    resolve(false);
                    return;
                }
                resolve(result?.[REVIEW_PROMPT_DISMISSED_KEY] === true);
            });
        } catch {
            resolve(false);
        }
    });

/** Persiste no chrome.storage.local que o convite de avaliação foi dispensado */
export const dismissReviewPrompt = (): Promise<void> =>
    new Promise((resolve) => {
        try {
            if (typeof chrome === 'undefined' || !chrome.storage?.local) {
                resolve();
                return;
            }
            chrome.storage.local.set({ [REVIEW_PROMPT_DISMISSED_KEY]: true }, () => {
                resolve();
            });
        } catch {
            resolve();
        }
    });
