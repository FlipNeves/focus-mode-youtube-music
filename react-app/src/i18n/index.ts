import { en, type MessageKey } from './en';
import { ptBR } from './ptBR';

export type Locale = 'en' | 'pt-BR';
export type LanguagePreference = 'auto' | Locale;
export type { MessageKey };

const DICTS: Record<Locale, Record<MessageKey, string>> = {
    en,
    'pt-BR': ptBR,
};

/** Detecta o idioma do navegador a partir de chrome.i18n ou navigator.language */
export const detectBrowserLocale = (explicitTag?: string): Locale => {
    let raw = explicitTag ?? '';

    if (!raw) {
        try {
            if (typeof chrome !== 'undefined' && typeof chrome.i18n?.getUILanguage === 'function') {
                raw = chrome.i18n.getUILanguage();
            }
        } catch {
            // Ignora fora do contexto da extensão
        }
    }

    if (!raw && typeof navigator !== 'undefined') {
        raw = navigator.language || '';
    }

    return raw.toLowerCase().startsWith('pt') ? 'pt-BR' : 'en';
};

export const resolveLocale = (preference: LanguagePreference = 'auto', browserLanguageTag?: string): Locale => {
    if (preference === 'en' || preference === 'pt-BR') {
        return preference;
    }
    return detectBrowserLocale(browserLanguageTag);
};

let activeLocale: Locale = detectBrowserLocale();

export const setActiveLocale = (preference: LanguagePreference = 'auto'): Locale => {
    activeLocale = resolveLocale(preference);
    return activeLocale;
};

export const getActiveLocale = (): Locale => activeLocale;

export const isPortugueseLocale = (): boolean => activeLocale === 'pt-BR';

export const translate = (
    locale: Locale,
    key: MessageKey,
    params?: Record<string, string | number>
): string => {
    let message = DICTS[locale][key] ?? DICTS.en[key];
    if (params) {
        for (const [paramKey, value] of Object.entries(params)) {
            message = message.replaceAll(`{${paramKey}}`, String(value));
        }
    }
    return message;
};

export const t = (key: MessageKey, params?: Record<string, string | number>): string =>
    translate(activeLocale, key, params);
