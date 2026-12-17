/**
 * Services barrel export
 *
 * @module services
 */

// Color extraction and theming
export {
    extractColor,
    extractPalette,
    pickPalette,
    toCssColor,
    applyThemeColor,
    applyThemePalette,
    setAlbumArtVariable,
    extractAndApplyTheme,
    type ColorPalette,
} from './ColorService';

// Time utilities
export { timeToSeconds, formatTime } from './TimeService';

// Centralized time state
export { timeStateService } from './TimeStateService';

// Communication with interceptor
export {
    MESSAGE_TYPES,
    setVolume,
    seekTo,
    getVideoId,
    onNextTrackUpdate,
    onPlayerState,
    playNext,
} from './YTMBridge';

// Share link of the current track
export { getCurrentTrackUrl } from './ShareService';

// Multiple listening sessions
export { sessionService } from './SessionService';

// Player repeat/shuffle mode helpers
export { parseRepeatMode, readRepeatModeFromDom, nextRepeatMode } from './PlayerModeService';

// Lyrics fetching & per-track offset
export {
    fetchLyrics,
    parseLRC,
    normalizeTitle,
    normalizeArtist,
    clearCache as clearLyricsCache,
    isInCache as isLyricsInCache,
    searchLyricsCandidates,
    setCachedLyrics,
    readNativeYtmLyrics,
    computeCenteredScrollTop,
    LYRICS_REQUEST_TIMEOUT_MS,
    LYRICS_TOTAL_TIMEOUT_MS,
    type CenteredScrollParams,
    LyricsUnavailableError,
} from './LyricsService';
export {
    loadLyricsOffset,
    saveLyricsOffset,
    clampOffset,
    formatOffset,
} from './LyricsOffsetService';
