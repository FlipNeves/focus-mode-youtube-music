/**
 * YouTube Music Interceptor
 * 
 * This script runs in the page context (not content script) to:
 * 1. Handle volume and seek commands via postMessage
 * 2. Extract next track information from the queue
 * 3. Observe player state changes
 * 
 * IMPORTANT: This file must remain as plain JavaScript (no modules)
 * because it runs in the page context via script injection.
 */

// ==========================================
// Section 1: Configuration & State
// ==========================================

/** Throttling for extract operations */
let lastExtractTime = 0;
let extractTrailingTimer = null;
const EXTRACT_THROTTLE_MS = 500;

/** Cache for last next track to avoid duplicate messages */
let lastNextTrack = null;

// ==========================================
// Section 2: Utility Functions
// ==========================================

/**
 * Normalize artist name for comparison
 * Handles multiple separators: commas, "e", "&"
 */
function normalizeArtist(artist) {
    if (!artist) return '';
    return artist.toLowerCase()
        .replace(/\s+(?:e|with|feat\.?|ft\.?)\s+/g, '|')
        .replace(/\s*[&,]\s*/g, '|')
        .split('|')
        .map(a => a.trim())
        .filter(a => a)
        .sort()
        .join('|');
}

const IS_PORTUGUESE = (navigator.language || '').toLowerCase().startsWith('pt');

/**
 * Warn once in the console when a YTM internal the extension relies on is
 * gone — YTM changes without notice, and silent failures are hard to trace.
 */
const warnedKeys = new Set();
function warnOnce(key, message) {
    if (warnedKeys.has(key)) return;
    warnedKeys.add(key);
    const prefix = IS_PORTUGUESE
        ? '[Aura for YouTube Music] O YouTube Music mudou: '
        : '[Aura for YouTube Music] YouTube Music changed: ';
    const suffix = IS_PORTUGUESE
        ? '. Recursos que dependem disso podem não funcionar.'
        : '. Features depending on it may stop working.';
    console.warn(prefix + message + suffix);
}

// ==========================================
// Section 3: Track Extraction
// ==========================================

/**
 * Extract track data from a queue item element
 */
function extractTrackFromQueueItem(item) {
    try {
        const title = item.querySelector('.song-title, .title, yt-formatted-string.title');
        const artist = item.querySelector('.byline, .secondary-flex-columns, yt-formatted-string.byline');

        if (title && title.textContent?.trim()) {
            return {
                nextTitle: title.textContent.trim(),
                nextArtist: artist?.textContent?.split('•')[0]?.trim() || '',
            };
        }
        return null;
    } catch (e) {
        return null;
    }
}

/**
 * Find active track index in a container
 */
function findActiveInContainer(items, nowPlayingTitle) {
    // First: check for selected attribute
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        const isSelected = item.hasAttribute('selected');
        if (isSelected) {
            const trackData = extractTrackFromQueueItem(item);
            if (trackData && trackData.nextTitle === nowPlayingTitle) {
                return i;
            }
        }
    }

    // Second: check for playing state
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        const playState = item.getAttribute('play-button-state');
        if (playState === 'playing' || playState === 'loading') {
            return i;
        }
    }

    // Third: match by title
    for (let i = items.length - 1; i >= 0; i--) {
        const item = items[i];
        const trackData = extractTrackFromQueueItem(item);
        if (trackData && trackData.nextTitle === nowPlayingTitle) {
            return i;
        }
    }

    return -1;
}

/**
 * Find the next valid track in a list of candidates
 */
function findNextValidTrack(searchItems, startIndex, nowPlayingTitle, nowPlayingArtist) {
    const currentNormalized = normalizeArtist(nowPlayingArtist);

    for (let i = startIndex; i < searchItems.length; i++) {
        const candidateItem = searchItems[i];
        const candidateData = extractTrackFromQueueItem(candidateItem);

        if (candidateData) {
            const candidateNormalized = normalizeArtist(candidateData.nextArtist);
            const isSameTitle = candidateData.nextTitle.toLowerCase() === nowPlayingTitle.toLowerCase();
            const isSameArtist = candidateNormalized === currentNormalized;
            const isDuplicate = isSameTitle && isSameArtist;

            if (isDuplicate) {
                continue;
            }

            return candidateData;
        }
    }
    return null;
}

/**
 * Main function to extract next track from player queue
 */
function extractNextTrackFromPlayer() {
    try {
        const now = Date.now();
        const elapsed = now - lastExtractTime;
        if (elapsed < EXTRACT_THROTTLE_MS) {
            if (!extractTrailingTimer) {
                extractTrailingTimer = setTimeout(function () {
                    extractTrailingTimer = null;
                    extractNextTrackFromPlayer();
                }, EXTRACT_THROTTLE_MS - elapsed);
            }
            return;
        }
        if (extractTrailingTimer) {
            clearTimeout(extractTrailingTimer);
            extractTrailingTimer = null;
        }
        lastExtractTime = now;

        // Get now playing info
        const nowPlayingTitle = document.querySelector('.content-info-wrapper .title')?.textContent?.trim();
        const nowPlayingArtist = document.querySelector('.content-info-wrapper .byline')?.textContent?.split('•')[0]?.trim();

        if (!nowPlayingTitle) {
            return;
        }

        // Get queue panel
        const queuePanel = document.querySelector('ytmusic-player-queue');
        if (!queuePanel) return;

        const contentsContainer = queuePanel.querySelector('#contents');
        const automixContainer = queuePanel.querySelector('#automix-contents');

        const contentsItems = contentsContainer ? Array.from(contentsContainer.querySelectorAll('ytmusic-player-queue-item')) : [];
        const automixItems = automixContainer ? Array.from(automixContainer.querySelectorAll('ytmusic-player-queue-item')) : [];

        if (contentsItems.length === 0 && automixItems.length === 0) return;

        // Find current position
        let localIndex = -1;
        let isInContents = false;
        let isInAutomix = false;

        localIndex = findActiveInContainer(contentsItems, nowPlayingTitle);
        if (localIndex !== -1) {
            isInContents = true;
        } else {
            localIndex = findActiveInContainer(automixItems, nowPlayingTitle);
            if (localIndex !== -1) {
                isInAutomix = true;
            }
        }

        if (localIndex === -1) {
            localIndex = 0;
            isInContents = contentsItems.length > 0;
        }

        // Determine search scope
        let searchItems = [];
        let startIndex = 0;

        if (isInContents) {
            if (localIndex + 1 < contentsItems.length) {
                searchItems = contentsItems;
                startIndex = localIndex + 1;
            } else {
                searchItems = automixItems;
                startIndex = 0;
            }
        } else if (isInAutomix) {
            searchItems = automixItems;
            startIndex = localIndex + 1;
        }

        // Find next track
        let nextData = findNextValidTrack(searchItems, startIndex, nowPlayingTitle, nowPlayingArtist);

        // Fallback: search automix if in contents and no result
        if (!nextData && isInContents && automixItems.length > 0) {
            nextData = findNextValidTrack(automixItems, 0, nowPlayingTitle, nowPlayingArtist);
        }

        // Send message if different from last
        if (nextData) {
            const nextKey = `${nextData.nextTitle}-${nextData.nextArtist}`;
            const lastKey = `${lastNextTrack?.nextTitle}-${lastNextTrack?.nextArtist}`;

            if (nextKey !== lastKey) {
                lastNextTrack = nextData;
                window.postMessage({
                    type: 'YTM_NEXT_TRACK_DOM',
                    data: nextData
                }, window.location.origin);
            }
        }
    } catch (e) {
        // Silent fail
    }
}

/**
 * Get the id of the video loaded in the player.
 * #movie_player is the YouTube player API; ytmusic-player-bar.playerApi is
 * only a fallback — it is undefined on current YTM builds.
 */
function getCurrentVideoId() {
    const sources = [
        () => document.getElementById('movie_player')?.getVideoData?.()?.video_id,
        () => document.querySelector('ytmusic-player-bar')?.playerApi?.getVideoData?.()?.video_id,
    ];

    for (const source of sources) {
        try {
            const videoId = source();
            if (videoId) return videoId;
        } catch (e) {
            // Try the next source
        }
    }

    if (document.getElementById('movie_player')) {
        warnOnce(
            'video-id',
            IS_PORTUGUESE
                ? 'o player não informa o id da música (getVideoData)'
                : 'player does not expose track id (getVideoData)'
        );
    }
    return null;
}

// ==========================================
// Section 3b: Player State & Play Next
// ==========================================

/**
 * Publish track position/duration straight from the player (#movie_player):
 * fractional seconds, relative to the track — finer than the player bar
 * slider (whole seconds) and immune to the MediaSource shared by gapless playback.
 */
function postPlayerState() {
    const player = document.getElementById('movie_player');
    if (!player) return;
    if (typeof player.getCurrentTime !== 'function' || typeof player.getDuration !== 'function') {
        warnOnce(
            'player-time',
            IS_PORTUGUESE
                ? 'o player não expõe getCurrentTime/getDuration'
                : 'player does not expose getCurrentTime/getDuration'
        );
        return;
    }

    try {
        const data = player.getVideoData?.() || {};
        window.postMessage({
            type: 'YTM_PLAYER_STATE',
            currentTime: player.getCurrentTime(),
            duration: player.getDuration(),
            videoId: data.video_id || null,
            playlistId: player.getPlaylistId?.() || null,
        }, window.location.origin);
    } catch (e) {
        // Player switching tracks
    }
}

/** YTM command that inserts a track (or playlist) right after the current one */
function buildPlayNextEndpoint(target, customToastText) {
    const watchEndpoint = target.videoId ? { videoId: target.videoId } : { playlistId: target.playlistId };
    const queueTarget = Object.assign({}, watchEndpoint, { onEmptyQueue: { watchEndpoint: watchEndpoint } });
    const defaultToast = target.videoId
        ? (IS_PORTUGUESE ? 'A música será tocada em seguida' : 'Song will play next')
        : (IS_PORTUGUESE ? 'A playlist será tocada em seguida' : 'Playlist will play next');
    const toastText = customToastText || defaultToast;

    return {
        queueAddEndpoint: {
            queueTarget: queueTarget,
            queueInsertPosition: 'INSERT_AFTER_CURRENT_VIDEO',
            commands: [{
                addToToastAction: {
                    item: { notificationTextRenderer: { successResponseText: { runs: [{ text: toastText }] } } },
                },
            }],
        },
    };
}

function getQueueItemData(item) {
    return item && (item.data || (item.__data && item.__data.data)) || null;
}

function getQueueItems() {
    var root = document.querySelector('ytmusic-player-queue') || document;
    return Array.from(root.querySelectorAll('ytmusic-player-queue-item'));
}

function extractQueueItemVideoId(item) {
    var data = getQueueItemData(item);
    if (data) {
        if (data.videoId) return data.videoId;
        if (data.navigationEndpoint && data.navigationEndpoint.watchEndpoint && data.navigationEndpoint.watchEndpoint.videoId) {
            return data.navigationEndpoint.watchEndpoint.videoId;
        }
        if (data.playlistPanelVideoRenderer && data.playlistPanelVideoRenderer.videoId) {
            return data.playlistPanelVideoRenderer.videoId;
        }
        if (
            data.primaryRenderer &&
            data.primaryRenderer.playlistPanelVideoRenderer &&
            data.primaryRenderer.playlistPanelVideoRenderer.videoId
        ) {
            return data.primaryRenderer.playlistPanelVideoRenderer.videoId;
        }
        var counterpart = Array.isArray(data.counterpart) ? data.counterpart[0] : null;
        var counterpartRenderer = counterpart && counterpart.counterpartRenderer && counterpart.counterpartRenderer.playlistPanelVideoRenderer;
        if (counterpartRenderer && counterpartRenderer.videoId) {
            return counterpartRenderer.videoId;
        }
    }

    var link = item && item.querySelector ? item.querySelector('a[href*="watch?v="]') : null;
    var href = link && link.getAttribute ? link.getAttribute('href') : null;
    if (href) {
        try {
            return new URL(href, window.location.origin).searchParams.get('v') || null;
        } catch (e) {
            return null;
        }
    }
    return null;
}

function findCurrentQueueIndex(items) {
    for (var i = items.length - 1; i >= 0; i--) {
        if (items[i].hasAttribute('selected')) {
            return i;
        }
    }
    for (var j = items.length - 1; j >= 0; j--) {
        var state = items[j].getAttribute('play-button-state');
        if (state === 'playing' || state === 'loading' || state === 'paused') {
            return j;
        }
    }
    return -1;
}

function countMatchingInUpcomingWindow(items, current, videoId) {
    if (!videoId) return 0;
    var start = current >= 0 ? current + 1 : 0;
    var end = Math.min(items.length, start + 5);
    var count = 0;
    for (var i = start; i < end; i++) {
        if (extractQueueItemVideoId(items[i]) === videoId) {
            count++;
        }
    }
    return count;
}

function captureQueueSnapshot(target) {
    var items = getQueueItems();
    var current = findCurrentQueueIndex(items);
    return {
        length: items.length,
        matchingInNextWindow: target.videoId ? countMatchingInUpcomingWindow(items, current, target.videoId) : 0,
    };
}

/** Did the queue change the way "play next" should have changed it? */
function playNextApplied(target, before, signals) {
    var items = getQueueItems();
    if (before.length === 0 && items.length > 0) return true;
    if (items.length > before.length) return true;
    if (signals && signals.toastSeen) return true;

    if (target.videoId) {
        var current = findCurrentQueueIndex(items);
        var matching = countMatchingInUpcomingWindow(items, current, target.videoId);
        if (matching > 0 && (matching > before.matchingInNextWindow || (signals && signals.queueMutated))) {
            return true;
        }
    } else if (signals && signals.queueMutated) {
        return true;
    }

    return false;
}

function observePlayNextSignals(toastText) {
    var signals = { queueMutated: false, toastSeen: false };
    var observers = [];

    if (typeof MutationObserver !== 'function') {
        return { signals: signals, disconnect: function () {} };
    }

    var queueEl = document.querySelector('ytmusic-player-queue');
    if (queueEl) {
        var queueObserver = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var added = mutations[i].addedNodes || [];
                for (var j = 0; j < added.length; j++) {
                    var node = added[j];
                    if (!node || node.nodeType !== 1) continue;
                    var tag = node.tagName;
                    if (
                        tag === 'YTMUSIC-PLAYER-QUEUE-ITEM' ||
                        tag === 'YTMUSIC-PLAYLIST-PANEL-VIDEO-WRAPPER-RENDERER' ||
                        (node.querySelector && node.querySelector('ytmusic-player-queue-item'))
                    ) {
                        signals.queueMutated = true;
                        return;
                    }
                }
            }
        });
        queueObserver.observe(queueEl, { childList: true, subtree: true });
        observers.push(queueObserver);
    }

    var popupEl = document.querySelector('ytmusic-popup-container');
    if (popupEl && toastText) {
        var checkToastNode = function (node) {
            if (!node) return false;
            var text = node.textContent || '';
            return text.indexOf(toastText) !== -1;
        };
        var toastObserver = new MutationObserver(function (mutations) {
            for (var i = 0; i < mutations.length; i++) {
                var m = mutations[i];
                if (m.type === 'attributes' && checkToastNode(m.target)) {
                    signals.toastSeen = true;
                    return;
                }
                if (m.type === 'characterData' && checkToastNode(m.target.parentNode || m.target)) {
                    signals.toastSeen = true;
                    return;
                }
                var added = m.addedNodes || [];
                for (var j = 0; j < added.length; j++) {
                    if (checkToastNode(added[j])) {
                        signals.toastSeen = true;
                        return;
                    }
                }
            }
        });
        toastObserver.observe(popupEl, {
            childList: true,
            subtree: true,
            characterData: true,
            attributes: true,
            attributeFilter: ['opened'],
        });
        observers.push(toastObserver);
    }

    return {
        signals: signals,
        disconnect: function () {
            for (var i = 0; i < observers.length; i++) {
                try {
                    observers[i].disconnect();
                } catch (e) {
                    // Ignore observer teardown errors
                }
            }
        },
    };
}

/**
 * Run the command the way a click on YTM's own "Tocar a seguir" menu item
 * does: YTM ignores the same command when called directly from outside.
 */
function runFromMenuItem(endpoint) {
    const app = document.querySelector('ytmusic-app');
    if (!app || !customElements.get('ytmusic-menu-service-item-renderer')) return false;

    const item = document.createElement('ytmusic-menu-service-item-renderer');
    item.setAttribute('aria-hidden', 'true');
    item.tabIndex = -1;
    item.style.position = 'fixed';
    item.style.top = '0';
    item.style.left = '0';
    item.style.width = '0';
    item.style.height = '0';
    item.style.overflow = 'hidden';
    item.style.opacity = '0';
    item.style.pointerEvents = 'none';
    item.style.visibility = 'hidden';
    item.style.display = 'none';
    app.appendChild(item);
    item.data = { text: { runs: [{ text: 'Tocar a seguir' }] }, serviceEndpoint: endpoint };
    item.click();
    setTimeout(function () { item.remove(); }, 1000);
    return true;
}

function runWithResolveCommand(endpoint) {
    const app = document.querySelector('ytmusic-app');
    if (!app || typeof app.resolveCommand !== 'function') return false;
    app.resolveCommand(endpoint);
    return true;
}

const wait = function (ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); };
const inFlightPlayNext = new Map();
const PLAY_NEXT_POLL_DELAYS_MS = [150, 350, 350, 350, 350, 350, 350, 350, 350, 350, 350, 350];
const SCROLL_GUARD_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);

function getCurrentScrollY() {
    return window.scrollY ||
        (document.scrollingElement && document.scrollingElement.scrollTop) ||
        (document.documentElement && document.documentElement.scrollTop) ||
        0;
}

function getCurrentRoute() {
    const loc = (typeof window !== 'undefined' && window.location) ? window.location : null;
    return loc ? ((loc.pathname || '') + (loc.search || '')) : '';
}

function createScrollGuard() {
    const startUrl = getCurrentRoute();
    const startScrollY = getCurrentScrollY();
    if (startScrollY <= 40) {
        return { restoreIfNeeded: function () {}, cleanup: function () {} };
    }

    let userScrolled = false;
    let restoring = false;

    const onWheel = function () { userScrolled = true; };
    const onTouchMove = function () { userScrolled = true; };
    const onKeyDown = function (e) {
        if (e && SCROLL_GUARD_KEYS.has(e.key)) {
            userScrolled = true;
        }
    };

    const restoreIfNeeded = function () {
        if (restoring || userScrolled) return;
        if (getCurrentRoute() !== startUrl) return;
        const currentY = getCurrentScrollY();
        if (currentY < Math.min(20, startScrollY - 20)) {
            restoring = true;
            try {
                if (typeof window.scrollTo === 'function') {
                    window.scrollTo(0, startScrollY);
                }
            } finally {
                restoring = false;
            }
        }
    };

    const onScroll = function () {
        restoreIfNeeded();
    };

    window.addEventListener('wheel', onWheel, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown, { capture: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return {
        restoreIfNeeded: restoreIfNeeded,
        cleanup: function () {
            window.removeEventListener('wheel', onWheel, { capture: true });
            window.removeEventListener('touchmove', onTouchMove, { capture: true });
            window.removeEventListener('keydown', onKeyDown, { capture: true });
            window.removeEventListener('scroll', onScroll);
        }
    };
}

function playNext(target, toastText) {
    const targetKey = target.videoId ? ('v:' + target.videoId) : ('p:' + target.playlistId);
    const existing = inFlightPlayNext.get(targetKey);
    if (existing) {
        return existing;
    }

    const defaultToast = target.videoId
        ? (IS_PORTUGUESE ? 'A música será tocada em seguida' : 'Song will play next')
        : (IS_PORTUGUESE ? 'A playlist será tocada em seguida' : 'Playlist will play next');
    const resolvedToastText = toastText || defaultToast;
    const endpoint = buildPlayNextEndpoint(target, resolvedToastText);

    const promise = (async function () {
        const observer = observePlayNextSignals(resolvedToastText);
        const scrollGuard = createScrollGuard();
        try {
            for (const run of [runFromMenuItem, runWithResolveCommand]) {
                const before = captureQueueSnapshot(target);
                observer.signals.queueMutated = false;
                observer.signals.toastSeen = false;

                try {
                    if (!run(endpoint)) continue;
                } catch (e) {
                    continue;
                }

                // The queue is filled from a network request: give it time
                for (let i = 0; i < PLAY_NEXT_POLL_DELAYS_MS.length; i++) {
                    await wait(PLAY_NEXT_POLL_DELAYS_MS[i]);
                    scrollGuard.restoreIfNeeded();
                    if (playNextApplied(target, before, observer.signals)) return true;
                }
            }

            warnOnce(
                'play-next',
                IS_PORTUGUESE
                    ? 'o comando "Tocar a seguir" não alterou a fila'
                    : '"Play next" command did not update the queue'
            );
            return false;
        } finally {
            scrollGuard.restoreIfNeeded();
            scrollGuard.cleanup();
            observer.disconnect();
            inFlightPlayNext.delete(targetKey);
        }
    })();

    inFlightPlayNext.set(targetKey, promise);
    return promise;
}

const annotatedTargetData = new WeakMap();

function extractPlayTargetFromData(data) {
    if (!data || typeof data !== 'object') return null;

    var menuItems = data.menu && data.menu.menuRenderer && data.menu.menuRenderer.items;
    if (Array.isArray(menuItems)) {
        for (var i = 0; i < menuItems.length; i++) {
            var service = menuItems[i] && menuItems[i].menuServiceItemRenderer;
            var qep = service && service.serviceEndpoint && service.serviceEndpoint.queueAddEndpoint;
            if (qep && qep.queueTarget) {
                if (qep.queueInsertPosition === 'INSERT_AFTER_CURRENT_VIDEO' || qep.queueTarget.videoId || qep.queueTarget.playlistId) {
                    if (qep.queueTarget.videoId) return { videoId: qep.queueTarget.videoId, playlistId: null };
                    if (qep.queueTarget.playlistId) return { videoId: null, playlistId: qep.queueTarget.playlistId };
                }
            }
        }
    }

    if (data.playlistItemData && data.playlistItemData.videoId) {
        return { videoId: data.playlistItemData.videoId, playlistId: null };
    }

    var playEndpoint =
        data.overlay &&
        data.overlay.musicItemThumbnailOverlayRenderer &&
        data.overlay.musicItemThumbnailOverlayRenderer.content &&
        data.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer &&
        data.overlay.musicItemThumbnailOverlayRenderer.content.musicPlayButtonRenderer.playNavigationEndpoint;
    if (playEndpoint) {
        if (playEndpoint.watchEndpoint && playEndpoint.watchEndpoint.videoId) {
            return { videoId: playEndpoint.watchEndpoint.videoId, playlistId: null };
        }
        if (playEndpoint.watchPlaylistEndpoint && playEndpoint.watchPlaylistEndpoint.playlistId) {
            return { videoId: null, playlistId: playEndpoint.watchPlaylistEndpoint.playlistId };
        }
    }

    if (data.navigationEndpoint) {
        if (data.navigationEndpoint.watchEndpoint && data.navigationEndpoint.watchEndpoint.videoId) {
            return { videoId: data.navigationEndpoint.watchEndpoint.videoId, playlistId: null };
        }
        if (data.navigationEndpoint.watchPlaylistEndpoint && data.navigationEndpoint.watchPlaylistEndpoint.playlistId) {
            return { videoId: null, playlistId: data.navigationEndpoint.watchPlaylistEndpoint.playlistId };
        }
        var browseId = data.navigationEndpoint.browseEndpoint && data.navigationEndpoint.browseEndpoint.browseId;
        if (typeof browseId === 'string' && browseId.indexOf('VL') === 0) {
            return { videoId: null, playlistId: browseId.slice(2) };
        }
    }

    if (Array.isArray(data.flexColumns)) {
        for (var c = 0; c < data.flexColumns.length; c++) {
            var runs =
                data.flexColumns[c] &&
                data.flexColumns[c].musicResponsiveListItemFlexColumnRenderer &&
                data.flexColumns[c].musicResponsiveListItemFlexColumnRenderer.text &&
                data.flexColumns[c].musicResponsiveListItemFlexColumnRenderer.text.runs;
            if (!Array.isArray(runs)) continue;
            for (var r = 0; r < runs.length; r++) {
                var nav = runs[r] && runs[r].navigationEndpoint;
                if (nav && nav.watchEndpoint && nav.watchEndpoint.videoId) {
                    return { videoId: nav.watchEndpoint.videoId, playlistId: null };
                }
            }
        }
    }

    return null;
}

function annotatePlayNextTargets() {
    var nodes = document.querySelectorAll('ytmusic-responsive-list-item-renderer, ytmusic-two-row-item-renderer');
    for (var i = 0; i < nodes.length; i++) {
        var el = nodes[i];
        var data = getQueueItemData(el);
        if (!data || annotatedTargetData.get(el) === data) continue;
        annotatedTargetData.set(el, data);

        var target = extractPlayTargetFromData(data);
        if (target && target.videoId) {
            el.dataset.fmpVideoId = target.videoId;
            delete el.dataset.fmpPlaylistId;
        } else if (target && target.playlistId) {
            el.dataset.fmpPlaylistId = target.playlistId;
            delete el.dataset.fmpVideoId;
        } else {
            delete el.dataset.fmpVideoId;
            delete el.dataset.fmpPlaylistId;
        }
    }
}

// ==========================================
// Section 4: Message Handlers
// ==========================================

/**
 * Handle incoming messages from the React app
 */
window.addEventListener('message', (event) => {
    if (event.source !== window) return;

    // Volume control
    if (event.data?.type === 'YTM_SET_VOLUME') {
        const value = event.data.value;
        const volumeSlider = document.querySelector('ytmusic-player-bar #volume-slider');

        if (volumeSlider) {
            volumeSlider.value = value;

            if (typeof volumeSlider._setImmediateValue === 'function') {
                volumeSlider._setImmediateValue(value);
            }
            if (typeof volumeSlider._updateKnob === 'function') {
                volumeSlider._updateKnob(value);
            }

            volumeSlider.dispatchEvent(new CustomEvent('immediate-value-change', { bubbles: true }));
            volumeSlider.dispatchEvent(new CustomEvent('value-change', { bubbles: true }));

            const video = document.querySelector('video');
            if (video) {
                if (value > 0 && video.muted) {
                    video.muted = false;
                }
                video.volume = Math.pow(value / 100, 2);
            }
        }
    }

    // Seek control
    if (event.data?.type === 'YTM_SEEK') {
        const time = event.data.time;
        if (typeof time !== 'number') return;

        const playerBar = document.querySelector('ytmusic-player-bar');
        if (playerBar && playerBar.playerApi && typeof playerBar.playerApi.seekTo === 'function') {
            playerBar.playerApi.seekTo(time);
            return;
        }

        const moviePlayer = document.getElementById('movie_player');
        if (moviePlayer && typeof moviePlayer.seekTo === 'function') {
            moviePlayer.seekTo(time);
            return;
        }

        const video = document.querySelector('video');
        if (video) {
            video.currentTime = time;
        }
    }

    // Video ID request
    if (event.data?.type === 'YTM_GET_VIDEO_ID') {
        window.postMessage({ type: 'YTM_VIDEO_ID_RESPONSE', videoId: getCurrentVideoId() }, window.location.origin);
    }

    // Play next ("Tocar a seguir")
    if (event.data?.type === 'YTM_PLAY_NEXT') {
        const requestId = event.data.requestId;
        const target = { videoId: event.data.videoId || null, playlistId: event.data.playlistId || null };
        if (!target.videoId && !target.playlistId) return;

        playNext(target, event.data.toastText).then(function (ok) {
            window.postMessage({ type: 'YTM_PLAY_NEXT_RESULT', requestId: requestId, ok: ok }, window.location.origin);
        });
    }

    if (event.data?.type === 'YTM_SCAN_PLAY_TARGETS') {
        annotatePlayNextTargets();
    }
});

// ==========================================
// Section 5: Player Observer
// ==========================================

/**
 * Observe player changes.
 *
 * O YTM recria a player bar e o <video> durante a sessão (SPA/anúncios),
 * então os vínculos são re-adquiridos sempre que o DOM muda — senão a
 * extração da próxima faixa e o envio do tempo morrem em silêncio.
 */
let mutationTimeout = null;
function debouncedExtract() {
    if (mutationTimeout) return;
    mutationTimeout = setTimeout(function () {
        mutationTimeout = null;
        extractNextTrackFromPlayer();
    }, 300);
}

let playerObserver = null;
let observedPlayerBar = null;

function ensurePlayerBindings() {
    const playerBar = document.querySelector('ytmusic-player-bar');
    if (playerBar && playerBar !== observedPlayerBar) {
        if (playerObserver) playerObserver.disconnect();
        playerObserver = new MutationObserver(debouncedExtract);
        playerObserver.observe(playerBar, {
            subtree: true,
            attributes: true,
            attributeFilter: ['selected', 'play-button-state'],
            childList: true
        });
        observedPlayerBar = playerBar;
        extractNextTrackFromPlayer();
    }

    const video = document.querySelector('video');
    if (video && !video.dataset.ytmInterceptorBound) {
        video.dataset.ytmInterceptorBound = 'true';
        video.addEventListener('play', debouncedExtract);
        video.addEventListener('loadeddata', debouncedExtract);
        video.addEventListener('timeupdate', postPlayerState);
        video.addEventListener('seeked', postPlayerState);
        video.addEventListener('loadeddata', postPlayerState);
    }
}

// ==========================================
// Section 6: Initialization
// ==========================================

let bindingsTimeout = null;
new MutationObserver(function () {
    if (bindingsTimeout) return;
    bindingsTimeout = setTimeout(function () {
        bindingsTimeout = null;
        ensurePlayerBindings();
        annotatePlayNextTargets();
    }, 500);
}).observe(document.documentElement, { childList: true, subtree: true });

ensurePlayerBindings();
annotatePlayNextTargets();
