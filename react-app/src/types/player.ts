/**
 * Player-related type definitions
 */

export type RepeatMode = 'off' | 'all' | 'one';

/**
 * Current state of the player
 */
export interface PlayerState {
    /** Whether audio is currently playing */
    isPlaying: boolean;
    /** Current volume level (0-100) */
    volume: number;
    /** Whether audio is currently muted */
    isMuted: boolean;
    /** Whether the current song is liked */
    isLiked: boolean;
    /** Current repeat mode */
    repeatMode: RepeatMode;
    /** Whether shuffle is active */
    isShuffled: boolean;
}

/**
 * Player control callbacks
 */
export interface PlayerControls {
    /** Toggle play/pause */
    playPause: () => void;
    /** Skip to next track */
    next: () => void;
    /** Go to previous track */
    prev: () => void;
    /** Set volume level (0-100) */
    setVolume: (value: number) => void;
    /** Toggle mute state */
    toggleMute: () => void;
    /** Toggle like status */
    toggleLike: () => void;
    /** Cycle repeat mode (off -> all -> one) */
    cycleRepeat: () => void;
    /** Shuffle playback queue */
    shuffle: () => void;
    /** Seek to a specific time in seconds */
    seekTo: (time: number) => void;
}

/**
 * Default player state
 */
export const DEFAULT_PLAYER_STATE: PlayerState = {
    isPlaying: false,
    volume: 50,
    isMuted: false,
    isLiked: false,
    repeatMode: 'off',
    isShuffled: false,
};
