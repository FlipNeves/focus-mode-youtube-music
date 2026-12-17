/**
 * Application Constants
 *
 * Centralized selectors and timing/cache constants.
 *
 * @module constants
 */

/**
 * Seletores do YouTube Music — fonte única do content script.
 *
 * O YTM muda o DOM sem aviso; os listados em CRITICAL_SELECTORS são
 * verificados em execução (YTMHealth) e avisam no console quando somem.
 * O interceptor.js roda no mundo da página, não importa módulos e mantém
 * as próprias cópias dos que usa.
 */
export const SELECTORS = {
    // Player bar: faixa atual e controles
    PLAYER_BAR: 'ytmusic-player-bar',
    TITLE: '.content-info-wrapper .title',
    ARTIST: '.content-info-wrapper .byline',
    ARTIST_LINKS: 'ytmusic-player-bar .content-info-wrapper .byline a',
    ALBUM_ART: '.thumbnail-image-wrapper img',
    TIME_INFO: 'ytmusic-player-bar .time-info',
    PROGRESS_BAR: 'ytmusic-player-bar #progress-bar',
    PLAY_PAUSE: '#play-pause-button',
    NEXT: '.next-button',
    PREVIOUS: '.previous-button',
    VOLUME_SLIDER: 'ytmusic-player-bar #volume-slider',
    MUTE_BUTTON: 'ytmusic-player-bar tp-yt-paper-icon-button.volume, ytmusic-player-bar .volume',
    REPEAT_BUTTON: 'ytmusic-player-bar tp-yt-paper-icon-button.repeat, ytmusic-player-bar .repeat',
    SHUFFLE_BUTTON: 'ytmusic-player-bar tp-yt-paper-icon-button.shuffle, ytmusic-player-bar .shuffle',
    LIKE_BUTTON: 'ytmusic-player-bar ytmusic-like-button-renderer #button-shape-like button',
    RIGHT_CONTROLS: '.right-controls-buttons',
    PLAYER_PAGE_TOGGLE: 'ytmusic-player-bar .toggle-player-page-button',
    VIDEO: 'video',

    // Player page e modo vídeo
    APP_LAYOUT: 'ytmusic-app-layout',
    PLAYER: 'ytmusic-player',
    PLAYER_VIDEO: 'ytmusic-player video',
    PLAYER_PAGE: 'ytmusic-player-page',
    SONG_IMAGE: 'ytmusic-player #song-image',
    AV_TOGGLE: 'ytmusic-av-toggle',

    // Fila
    QUEUE: 'ytmusic-player-queue',
    QUEUE_ITEM: 'ytmusic-player-queue-item',
    QUEUE_ITEM_TITLE: '.song-title, .title',
    QUEUE_ITEM_BYLINE: '.byline',
    QUEUE_ITEM_PLAY: 'ytmusic-play-button-renderer',

    // Navegação e menu lateral
    NAV_BAR: 'ytmusic-nav-bar',
    NAV_LEFT: 'ytmusic-nav-bar .left-content',
    NAV_RIGHT: 'ytmusic-nav-bar .right-content',
    GUIDE_DRAWER: 'tp-yt-app-drawer#guide',
    GUIDE_TOGGLE: 'ytmusic-nav-bar yt-icon-button#guide-button button, ytmusic-nav-bar yt-icon-button#guide-button',
    GUIDE: 'ytmusic-guide-renderer#guide-renderer, #guide-renderer',
    /** Itens da seção principal do rail recolhido (abaixo de "Biblioteca") */
    MINI_GUIDE_PRIMARY_ITEMS: '#mini-guide-renderer ytmusic-guide-section-renderer[is-primary] #items',
    MINI_GUIDE_ITEMS: '#mini-guide-renderer #items',
} as const;

export type SelectorName = keyof typeof SELECTORS;

/** Sem estes, o modo foco não funciona: o YTMHealth avisa quando somem */
export const CRITICAL_SELECTORS: readonly SelectorName[] = [
    'TITLE',
    'ARTIST',
    'TIME_INFO',
    'PROGRESS_BAR',
    'PLAY_PAUSE',
    'NEXT',
    'PREVIOUS',
    'VOLUME_SLIDER',
    'LIKE_BUTTON',
    'RIGHT_CONTROLS',
];

/**
 * Vermelho da marca na versão legível sobre fundo escuro: destaque do modo foco
 * quando a capa não pode ser lida. Espelha --fmp-brand-text.
 */
export const BRAND_COLOR = '#FF4D5E';

/**
 * Timing constants (in milliseconds)
 */
export const TIMING = {
    DEBOUNCE_SONG_CHANGE: 500,
    THROTTLE_TIME_UPDATE: 250,
    TOAST_DURATION: 2000,
    RETRY_INTERVAL: 1000,
    MESSAGE_TIMEOUT: 500,
} as const;

/**
 * Cache limits
 */
export const LIMITS = {
    MAX_LYRICS_CACHE: 50,
} as const;

export const EDGE_STORE_URL =
    'https://microsoftedge.microsoft.com/addons/detail/pldfnpciekkfilhlaeoncmejmdhkhjci';
