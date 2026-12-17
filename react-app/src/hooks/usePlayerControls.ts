/**
 * usePlayerControls - Hook for player control actions
 *
 * Single Responsibility: Provide player control callbacks
 */

import { useCallback, useState, useEffect, useRef } from 'react';
import type { PlayerControls, RepeatMode } from '../types';
import { SELECTORS } from '../constants';
import {
    setVolume as bridgeSetVolume,
    seekTo as bridgeSeekTo,
    readRepeatModeFromDom,
    nextRepeatMode,
} from '../services';
import { watchDom } from '../services/DomWatcher';

const getPlayerVideo = (): HTMLVideoElement | null =>
    document.querySelector<HTMLVideoElement>(SELECTORS.PLAYER_VIDEO) ||
    document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);

/**
 * Hook providing player control functions
 *
 * Abstracts DOM interactions for controlling the YouTube Music player
 */
export const usePlayerControls = (): PlayerControls & {
    volume: number;
    isMuted: boolean;
    isLiked: boolean;
    isPlaying: boolean;
    repeatMode: RepeatMode;
    isShuffled: boolean;
} => {
    const [volume, setVolumeState] = useState(50);
    const [isMuted, setIsMuted] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
    const [isShuffled, setIsShuffled] = useState(false);
    const lastNonZeroVolumeRef = useRef(50);

    // Event-driven state synchronization (replaces 2s polling for instant updates)
    useEffect(() => {
        const syncInitialState = () => {
            const video = getPlayerVideo();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const volumeSlider = document.querySelector(SELECTORS.VOLUME_SLIDER) as any;
            if (volumeSlider && typeof volumeSlider.value === 'number') {
                const sliderVol = volumeSlider.value;
                const muted = video ? (video.muted || sliderVol === 0) : sliderVol === 0;
                if (sliderVol > 0) lastNonZeroVolumeRef.current = sliderVol;
                setVolumeState(muted ? 0 : sliderVol);
                setIsMuted(muted);
            } else if (video) {
                const vol = video.muted ? 0 : Math.round(Math.sqrt(video.volume) * 100);
                if (vol > 0) lastNonZeroVolumeRef.current = vol;
                setVolumeState(vol);
                setIsMuted(video.muted || video.volume === 0);
            }

            const likeBtn = document.querySelector(SELECTORS.LIKE_BUTTON);
            if (likeBtn) {
                setIsLiked(likeBtn.getAttribute('aria-pressed') === 'true');
            }

            if (video) {
                setIsPlaying(!video.paused);
            }

            setRepeatMode(readRepeatModeFromDom());

            const shuffleBtn = document.querySelector(SELECTORS.SHUFFLE_BUTTON);
            if (shuffleBtn) {
                setIsShuffled(shuffleBtn.getAttribute('aria-pressed') === 'true');
            }
        };

        syncInitialState();

        const handlePlay = () => setIsPlaying(true);
        const handlePause = () => setIsPlaying(false);
        const handleVolumeChange = (e: Event) => {
            const video = e.target as HTMLVideoElement;
            const vol = video.muted ? 0 : Math.round(Math.sqrt(video.volume) * 100);
            if (vol > 0) {
                lastNonZeroVolumeRef.current = vol;
            }
            setVolumeState(vol);
            setIsMuted(video.muted || video.volume === 0);
        };

        let boundVideo: HTMLVideoElement | null = null;
        const unbindVideoEvents = () => {
            if (!boundVideo) return;
            boundVideo.removeEventListener('play', handlePlay);
            boundVideo.removeEventListener('playing', handlePlay);
            boundVideo.removeEventListener('pause', handlePause);
            boundVideo.removeEventListener('volumechange', handleVolumeChange);
            delete boundVideo.dataset.playerControlsBound;
            boundVideo = null;
        };

        const bindVideoEvents = () => {
            const video = getPlayerVideo();
            if (!video) return;
            if (boundVideo && boundVideo !== video) {
                unbindVideoEvents();
            }
            if (!video.dataset.playerControlsBound) {
                video.dataset.playerControlsBound = 'true';
                boundVideo = video;
                video.addEventListener('play', handlePlay);
                video.addEventListener('playing', handlePlay);
                video.addEventListener('pause', handlePause);
                video.addEventListener('volumechange', handleVolumeChange);
                setIsPlaying(!video.paused);
                setIsMuted(video.muted || video.volume === 0);
            }
        };

        // MutationObservers re-adquiridos caso a SPA recrie os elementos
        let likeObserver: MutationObserver | null = null;
        let observedLikeBtn: Element | null = null;
        const ensureLikeObserver = () => {
            const likeBtn = document.querySelector(SELECTORS.LIKE_BUTTON);
            if (!likeBtn || likeBtn === observedLikeBtn) return;

            likeObserver?.disconnect();
            likeObserver = new MutationObserver(() => {
                setIsLiked(likeBtn.getAttribute('aria-pressed') === 'true');
            });
            likeObserver.observe(likeBtn, {
                attributes: true,
                attributeFilter: ['aria-pressed'],
            });
            observedLikeBtn = likeBtn;
            setIsLiked(likeBtn.getAttribute('aria-pressed') === 'true');
        };

        let barObserver: MutationObserver | null = null;
        let observedBar: Element | null = null;
        const ensureBarObserver = () => {
            const bar = document.querySelector(SELECTORS.PLAYER_BAR);
            if (!bar || bar === observedBar) return;

            barObserver?.disconnect();
            barObserver = new MutationObserver(() => {
                setRepeatMode(readRepeatModeFromDom());
            });
            barObserver.observe(bar, {
                attributes: true,
                attributeFilter: ['repeat-mode'],
            });
            observedBar = bar;
            setRepeatMode(readRepeatModeFromDom());
        };

        let repeatObserver: MutationObserver | null = null;
        let observedRepeatBtn: Element | null = null;
        const ensureRepeatObserver = () => {
            const repeatBtn = document.querySelector(SELECTORS.REPEAT_BUTTON);
            if (!repeatBtn || repeatBtn === observedRepeatBtn) return;

            repeatObserver?.disconnect();
            repeatObserver = new MutationObserver(() => {
                setRepeatMode(readRepeatModeFromDom());
            });
            repeatObserver.observe(repeatBtn, {
                attributes: true,
                attributeFilter: ['aria-pressed', 'icon'],
            });
            observedRepeatBtn = repeatBtn;
            setRepeatMode(readRepeatModeFromDom());
        };

        let shuffleObserver: MutationObserver | null = null;
        let observedShuffleBtn: Element | null = null;
        const ensureShuffleObserver = () => {
            const shuffleBtn = document.querySelector(SELECTORS.SHUFFLE_BUTTON);
            if (!shuffleBtn || shuffleBtn === observedShuffleBtn) return;

            shuffleObserver?.disconnect();
            shuffleObserver = new MutationObserver(() => {
                setIsShuffled(shuffleBtn.getAttribute('aria-pressed') === 'true');
            });
            shuffleObserver.observe(shuffleBtn, {
                attributes: true,
                attributeFilter: ['aria-pressed'],
            });
            observedShuffleBtn = shuffleBtn;
            setIsShuffled(shuffleBtn.getAttribute('aria-pressed') === 'true');
        };

        const stopWatching = watchDom(() => {
            bindVideoEvents();
            ensureLikeObserver();
            ensureBarObserver();
            ensureRepeatObserver();
            ensureShuffleObserver();
        });

        return () => {
            stopWatching();
            likeObserver?.disconnect();
            barObserver?.disconnect();
            repeatObserver?.disconnect();
            shuffleObserver?.disconnect();

            if (boundVideo) {
                unbindVideoEvents();
            }
        };
    }, []);

    const playPause = useCallback(() => {
        setIsPlaying(prev => !prev);
        document.querySelector<HTMLElement>(SELECTORS.PLAY_PAUSE)?.click();
    }, []);

    const next = useCallback(() => {
        document.querySelector<HTMLElement>(SELECTORS.NEXT)?.click();
    }, []);

    const prev = useCallback(() => {
        document.querySelector<HTMLElement>(SELECTORS.PREVIOUS)?.click();
    }, []);

    const setVolume = useCallback((value: number) => {
        if (value > 0) {
            lastNonZeroVolumeRef.current = value;
        }
        bridgeSetVolume(value);
        setVolumeState(value);
        setIsMuted(value === 0);
    }, []);

    const toggleMute = useCallback(() => {
        const video = getPlayerVideo();
        const muteBtn = document.querySelector<HTMLElement>(SELECTORS.MUTE_BUTTON);

        if (muteBtn) {
            const currentlyMuted = video ? (video.muted || video.volume === 0) : false;
            if (currentlyMuted && video && video.volume === 0) {
                bridgeSetVolume(lastNonZeroVolumeRef.current || 50);
            }
            muteBtn.click();
            return;
        }

        const currentlyMuted = video ? (video.muted || video.volume === 0) : false;
        const target = currentlyMuted ? (lastNonZeroVolumeRef.current || 50) : 0;
        bridgeSetVolume(target);
        setVolumeState(target);
        setIsMuted(target === 0);
    }, []);

    const toggleLike = useCallback(() => {
        const likeBtn = document.querySelector<HTMLElement>(SELECTORS.LIKE_BUTTON);
        if (likeBtn) {
            likeBtn.click();
            setTimeout(() => {
                const updatedBtn = document.querySelector(SELECTORS.LIKE_BUTTON);
                const isNowLiked = updatedBtn?.getAttribute('aria-pressed') === 'true';
                setIsLiked(isNowLiked);
            }, 200);
        }
    }, []);

    const cycleRepeat = useCallback(() => {
        const repeatBtn = document.querySelector<HTMLElement>(SELECTORS.REPEAT_BUTTON);
        if (repeatBtn) {
            setRepeatMode((prevMode) => nextRepeatMode(prevMode));
            repeatBtn.click();
        }
    }, []);

    const shuffle = useCallback(() => {
        document.querySelector<HTMLElement>(SELECTORS.SHUFFLE_BUTTON)?.click();
    }, []);

    const seekTo = useCallback((time: number) => {
        bridgeSeekTo(time);
    }, []);

    return {
        playPause,
        next,
        prev,
        setVolume,
        toggleMute,
        toggleLike,
        cycleRepeat,
        shuffle,
        seekTo,
        volume,
        isMuted,
        isLiked,
        isPlaying,
        repeatMode,
        isShuffled,
    };
};
