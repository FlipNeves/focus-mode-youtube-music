/**
 * PreferencesService - Preferências da extensão (chrome.storage.local)
 *
 * Lidas pelo content script, pelo background e pela página de opções.
 * Qualquer falha do storage (contexto invalidado, fora da extensão) cai nos
 * valores padrão em vez de quebrar a interface.
 */

import { setActiveLocale, type LanguagePreference } from '../i18n';

export type LyricsFontSize = 'sm' | 'md' | 'lg';
export type IncomingLinkAction = 'ask' | 'queue' | 'new' | 'replace';
export type FocusBackdropStyle = 'mesh' | 'blur' | 'oled';
export type PageBackdropMode = 'off' | 'aurora' | 'cover';

export interface Preferences {
    /** Abre o modo foco sozinho quando a música começa */
    autoOpenFocus: boolean;
    /** Mantém o menu lateral do YTM recolhido (playlists ficam no atalho da extensão) */
    collapseSidebar: boolean;
    /** Usa a cor da capa em detalhes do YTM (barra de progresso, título da faixa) */
    tintYouTubeMusic: boolean;
    /** Plano de fundo dinâmico na página inteira do YTM */
    pageBackdrop: PageBackdropMode;
    /** Transforma a player bar em uma cápsula flutuante em vidro fosco */
    floatingPlayerBar: boolean;
    /** Cards, playlists, linhas e transições de página renovados */
    enhancedCards: boolean;
    /** Efeitos atmosféricos sutis na tela (partículas, grão, pulso) */
    screenEffects: boolean;
    /** Reabre a última sessão, pausada, quando o navegador inicia */
    reopenOnStartup: boolean;
    /** Lembrados entre aberturas do modo foco */
    showLyrics: boolean;
    showVideo: boolean;
    /** Tamanho da fonte no painel de letras */
    lyricsFontSize: LyricsFontSize;
    /** Exibe relógio discreto no Modo Foco */
    showClock: boolean;
    /** Comportamento ao receber um link externo com sessão ativa tocando */
    incomingLinkAction: IncomingLinkAction;
    /** Estilo de fundo do Modo Foco */
    focusBackdropStyle: FocusBackdropStyle;
    /** Botão "+" de Tocar a seguir em 1 clique nas listas do YTM */
    quickPlayNext: boolean;
    /** Oculta prateleiras de Shorts/Samples ("Tocou no Shorts") e promoções na Home */
    cleanHome: boolean;
    /** Oculta prateleiras e atalho de Podcasts/Episódios */
    hidePodcasts: boolean;
    /** Substitui a faixa de categorias na Home por um botão "Categorias" configurável */
    compactCategories: boolean;
    /** Segundos antes do fim da música atual para iniciar a próxima com fade */
    earlyTransitionSeconds: number;
    /** Idioma da interface ('auto' detecta do navegador) */
    language: LanguagePreference;
}

export const EARLY_TRANSITION_OPTIONS = [0, 3, 5, 8, 12] as const;

export const DEFAULT_PREFERENCES: Preferences = {
    autoOpenFocus: false,
    collapseSidebar: true,
    tintYouTubeMusic: true,
    pageBackdrop: 'aurora',
    floatingPlayerBar: true,
    enhancedCards: true,
    screenEffects: true,
    reopenOnStartup: false,
    showLyrics: false,
    showVideo: false,
    lyricsFontSize: 'md',
    showClock: false,
    incomingLinkAction: 'ask',
    focusBackdropStyle: 'mesh',
    quickPlayNext: true,
    cleanHome: true,
    hidePodcasts: false,
    compactCategories: true,
    earlyTransitionSeconds: 0,
    language: 'auto',
};

export const PREFERENCES_KEY = 'fmpPreferences';

const isValidLanguage = (value: unknown): value is LanguagePreference =>
    value === 'auto' || value === 'en' || value === 'pt-BR';

const isValidLyricsFontSize = (value: unknown): value is LyricsFontSize =>
    value === 'sm' || value === 'md' || value === 'lg';

export const isValidIncomingLinkAction = (value: unknown): value is IncomingLinkAction =>
    value === 'ask' || value === 'queue' || value === 'new' || value === 'replace';

const isValidBackdropStyle = (value: unknown): value is FocusBackdropStyle =>
    value === 'mesh' || value === 'blur' || value === 'oled';

const isValidPageBackdrop = (value: unknown): value is PageBackdropMode =>
    value === 'off' || value === 'aurora' || value === 'cover';

const isValidEarlyTransitionSeconds = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 15;

/** Completa o que veio do storage com os padrões, descartando valores inválidos */
export const mergePreferences = (stored: unknown): Preferences => {
    const result = { ...DEFAULT_PREFERENCES };
    if (stored && typeof stored === 'object') {
        const record = stored as Record<string, unknown>;
        const booleanKeys: (keyof Pick<
            Preferences,
            | 'autoOpenFocus'
            | 'collapseSidebar'
            | 'tintYouTubeMusic'
            | 'floatingPlayerBar'
            | 'enhancedCards'
            | 'screenEffects'
            | 'reopenOnStartup'
            | 'showLyrics'
            | 'showVideo'
            | 'showClock'
            | 'quickPlayNext'
            | 'cleanHome'
            | 'hidePodcasts'
            | 'compactCategories'
        >)[] = [
            'autoOpenFocus',
            'collapseSidebar',
            'tintYouTubeMusic',
            'floatingPlayerBar',
            'enhancedCards',
            'screenEffects',
            'reopenOnStartup',
            'showLyrics',
            'showVideo',
            'showClock',
            'quickPlayNext',
            'cleanHome',
            'hidePodcasts',
            'compactCategories',
        ];
        for (const key of booleanKeys) {
            const value = record[key];
            if (typeof value === 'boolean') {
                result[key] = value;
            }
        }
        if (isValidLyricsFontSize(record.lyricsFontSize)) {
            result.lyricsFontSize = record.lyricsFontSize;
        }
        if (isValidIncomingLinkAction(record.incomingLinkAction)) {
            result.incomingLinkAction = record.incomingLinkAction;
        }
        if (isValidBackdropStyle(record.focusBackdropStyle)) {
            result.focusBackdropStyle = record.focusBackdropStyle;
        }
        if (isValidPageBackdrop(record.pageBackdrop)) {
            result.pageBackdrop = record.pageBackdrop;
        }
        if (isValidEarlyTransitionSeconds(record.earlyTransitionSeconds)) {
            result.earlyTransitionSeconds = record.earlyTransitionSeconds;
        }
        if (isValidLanguage(record.language)) {
            result.language = record.language;
        }
    }
    return result;
};

const getArea = (): chrome.storage.LocalStorageArea | null => {
    try {
        return typeof chrome !== 'undefined' && chrome.storage?.local ? chrome.storage.local : null;
    } catch {
        return null;
    }
};

export const loadPreferences = (): Promise<Preferences> =>
    new Promise(resolve => {
        const area = getArea();
        if (!area) {
            resolve({ ...DEFAULT_PREFERENCES });
            return;
        }
        try {
            area.get([PREFERENCES_KEY], (result) => {
                if (chrome.runtime.lastError) {
                    resolve({ ...DEFAULT_PREFERENCES });
                    return;
                }
                const merged = mergePreferences(result?.[PREFERENCES_KEY]);
                preloaded = merged;
                resolve(merged);
            });
        } catch {
            // Contexto da extensão invalidado (extensão recarregada/atualizada)
            resolve({ ...DEFAULT_PREFERENCES });
        }
    });

let preloaded: Preferences = { ...DEFAULT_PREFERENCES };

/** Carrega antes do primeiro render, para os estados iniciais já virem certos */
export const preloadPreferences = async (): Promise<Preferences> => {
    preloaded = await loadPreferences();
    setActiveLocale(preloaded.language);
    return preloaded;
};

/** Valores carregados por preloadPreferences (padrões, se ainda não carregou) */
export const getPreloadedPreferences = (): Preferences => preloaded;

/** Alias para leitura síncrona atual das preferências em serviços */
export const getCurrentPreferences = (): Preferences => preloaded;

let saveQueue: Promise<void> = Promise.resolve();

export const savePreferences = (patch: Partial<Preferences>): Promise<void> => {
    preloaded = mergePreferences({ ...preloaded, ...patch });
    const run = saveQueue.then(async () => {
        const area = getArea();
        const current = await loadPreferences();
        const next = mergePreferences({ ...current, ...patch });
        preloaded = next;
        if (!area) return;

        await new Promise<void>(resolve => {
            try {
                area.set({ [PREFERENCES_KEY]: next }, () => {
                    void chrome.runtime.lastError;
                    resolve();
                });
            } catch {
                resolve();
            }
        });
    });
    saveQueue = run.catch(() => undefined);
    return run;
};

/** Avisa quando as preferências mudam (em qualquer aba ou na página de opções) */
export const onPreferencesChange = (listener: (preferences: Preferences) => void): (() => void) => {
    const handler = (changes: Record<string, chrome.storage.StorageChange>, areaName: string) => {
        if (areaName === 'local' && changes[PREFERENCES_KEY]) {
            const merged = mergePreferences(changes[PREFERENCES_KEY].newValue);
            preloaded = merged;
            setActiveLocale(merged.language);
            listener(merged);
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
            // Contexto invalidado: o listener já morreu junto
        }
    };
};
