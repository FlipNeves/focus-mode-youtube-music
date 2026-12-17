import { useEffect } from 'react';
import { SELECTORS } from '../../constants';
import {
    computeSmoothVolume,
    evaluateTransitionPhase,
    FADE_IN_DURATION_SECONDS,
} from '../../services/EarlyTransitionService';
import { readRepeatModeFromDom } from '../../services/PlayerModeService';
import { onPlayerState, type PlayerSnapshot } from '../../services/YTMBridge';

const isNextButtonEnabled = (): HTMLElement | null => {
    const btn = document.querySelector<HTMLElement>(SELECTORS.NEXT);
    if (!btn) return null;
    if (btn.hasAttribute('disabled') || btn.getAttribute('aria-disabled') === 'true') {
        return null;
    }
    return btn;
};

const isAdShowing = (): boolean => {
    const moviePlayer = document.getElementById('movie_player');
    return Boolean(moviePlayer?.classList.contains('ad-showing'));
};

export const useEarlyTransition = (leadSeconds: number) => {
    useEffect(() => {
        if (leadSeconds <= 0) return;

        let baseVolume: number | null = null;
        let mode: 'idle' | 'fading-out' | 'awaiting-next' | 'fading-in' = 'idle';
        let skippedTrackKey = '';
        let skipTriggerTime = 0;
        let fadeInStartTime = 0;
        let lastManualSeekAt = 0;
        let rampTimer: ReturnType<typeof setInterval> | null = null;
        let safetyRestoreTimer: ReturnType<typeof setTimeout> | null = null;

        const clearTimers = () => {
            if (rampTimer !== null) {
                clearInterval(rampTimer);
                rampTimer = null;
            }
            if (safetyRestoreTimer !== null) {
                clearTimeout(safetyRestoreTimer);
                safetyRestoreTimer = null;
            }
        };

        const restoreVolumeAndReset = () => {
            clearTimers();
            const video = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
            if (video && baseVolume !== null && !video.muted) {
                video.volume = baseVolume;
            }
            baseVolume = null;
            mode = 'idle';
        };

        const startFadeIn = () => {
            clearTimers();
            const video = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
            if (!video || baseVolume === null || video.muted) {
                baseVolume = null;
                mode = 'idle';
                return;
            }

            const targetBase = baseVolume;
            mode = 'fading-in';
            fadeInStartTime = performance.now();
            video.volume = computeSmoothVolume(targetBase, 0, 'in');

            rampTimer = setInterval(() => {
                const currentVideo = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
                if (!currentVideo || currentVideo.muted) {
                    clearTimers();
                    baseVolume = null;
                    mode = 'idle';
                    return;
                }
                if (currentVideo.paused) return;

                const elapsed = (performance.now() - fadeInStartTime) / 1000;
                const progress = elapsed / FADE_IN_DURATION_SECONDS;
                currentVideo.volume = computeSmoothVolume(targetBase, progress, 'in');

                if (progress >= 1) {
                    clearTimers();
                    currentVideo.volume = targetBase;
                    baseVolume = null;
                    mode = 'idle';
                }
            }, 50);
        };

        const handleSnapshot = (snapshot: PlayerSnapshot) => {
            const video = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
            if (!video) return;

            const trackKey =
                snapshot.videoId ||
                document.querySelector(SELECTORS.TITLE)?.textContent?.trim() ||
                '';

            if (mode === 'awaiting-next') {
                const trackChanged =
                    (trackKey !== '' && trackKey !== skippedTrackKey) ||
                    (snapshot.currentTime < 2.5 && Date.now() - skipTriggerTime > 250);
                if (trackChanged && !video.paused) {
                    skippedTrackKey = '';
                    startFadeIn();
                }
                return;
            }

            if (mode === 'fading-in') return;

            if (Date.now() - lastManualSeekAt < 2000) {
                if (mode === 'fading-out') restoreVolumeAndReset();
                return;
            }

            if (isAdShowing()) {
                if (mode === 'fading-out') restoreVolumeAndReset();
                return;
            }

            const evaluation = evaluateTransitionPhase({
                currentTime: snapshot.currentTime,
                duration: snapshot.duration,
                leadSeconds,
                repeatMode: readRepeatModeFromDom(),
                isPaused: video.paused,
                alreadySkipped: trackKey !== '' && trackKey === skippedTrackKey,
            });

            if (evaluation.phase === 'idle') {
                if (mode === 'fading-out') restoreVolumeAndReset();
                return;
            }

            const nextBtn = isNextButtonEnabled();
            if (!nextBtn) {
                if (mode === 'fading-out') restoreVolumeAndReset();
                return;
            }

            if (evaluation.phase === 'fade-out') {
                if (mode === 'idle') {
                    if (video.muted || video.volume <= 0) return;
                    baseVolume = video.volume;
                    mode = 'fading-out';
                }
                if (baseVolume !== null && !video.muted) {
                    video.volume = computeSmoothVolume(baseVolume, evaluation.fadeProgress, 'out');
                }
                return;
            }

            if (evaluation.phase === 'skip') {
                if (baseVolume === null && !video.muted && video.volume > 0) {
                    baseVolume = video.volume;
                }
                if (baseVolume !== null && !video.muted) {
                    video.volume = computeSmoothVolume(baseVolume, 1, 'out');
                }
                skippedTrackKey = trackKey;
                skipTriggerTime = Date.now();
                mode = 'awaiting-next';
                nextBtn.click();

                if (safetyRestoreTimer !== null) clearTimeout(safetyRestoreTimer);
                safetyRestoreTimer = setTimeout(() => {
                    if (mode === 'awaiting-next') {
                        restoreVolumeAndReset();
                    }
                }, 4000);
            }
        };

        const handlePause = () => {
            if (mode === 'fading-out' || mode === 'fading-in') {
                restoreVolumeAndReset();
            }
        };

        const handleSeeked = () => {
            lastManualSeekAt = Date.now();
            if (mode === 'fading-out') {
                restoreVolumeAndReset();
            }
        };

        const handleEnded = () => {
            if (mode === 'fading-out') {
                restoreVolumeAndReset();
            }
        };

        const boundVideo = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
        boundVideo?.addEventListener('pause', handlePause);
        boundVideo?.addEventListener('seeked', handleSeeked);
        boundVideo?.addEventListener('ended', handleEnded);

        const unsubscribe = onPlayerState(handleSnapshot);

        return () => {
            unsubscribe();
            boundVideo?.removeEventListener('pause', handlePause);
            boundVideo?.removeEventListener('seeked', handleSeeked);
            boundVideo?.removeEventListener('ended', handleEnded);
            restoreVolumeAndReset();
        };
    }, [leadSeconds]);
};
