import type { RepeatMode } from '../types';

export const MIN_TRACK_DURATION_SECONDS = 25;
export const FADE_OUT_DURATION_SECONDS = 1.8;
export const FADE_IN_DURATION_SECONDS = 1.4;
export const MIN_FADE_FLOOR_RATIO = 0.06;
export const FADE_IN_START_RATIO = 0.1;

export type TransitionPhase = 'idle' | 'fade-out' | 'skip';

export interface EvaluateTransitionParams {
    currentTime: number;
    duration: number;
    leadSeconds: number;
    repeatMode: RepeatMode;
    isPaused: boolean;
    alreadySkipped: boolean;
}

export interface TransitionEvaluation {
    phase: TransitionPhase;
    fadeProgress: number;
}

const clamp = (value: number, min: number, max: number): number =>
    Math.min(max, Math.max(min, value));

export const evaluateTransitionPhase = ({
    currentTime,
    duration,
    leadSeconds,
    repeatMode,
    isPaused,
    alreadySkipped,
}: EvaluateTransitionParams): TransitionEvaluation => {
    if (
        leadSeconds <= 0 ||
        isPaused ||
        alreadySkipped ||
        repeatMode === 'one' ||
        !Number.isFinite(duration) ||
        !Number.isFinite(currentTime) ||
        duration < MIN_TRACK_DURATION_SECONDS ||
        currentTime < 5
    ) {
        return { phase: 'idle', fadeProgress: 0 };
    }

    const remaining = duration - currentTime;
    if (remaining <= 0.35) {
        return { phase: 'idle', fadeProgress: 0 };
    }

    if (remaining <= leadSeconds) {
        return { phase: 'skip', fadeProgress: 1 };
    }

    const fadeStartRemaining = leadSeconds + FADE_OUT_DURATION_SECONDS;
    if (remaining <= fadeStartRemaining) {
        const fadeProgress = clamp(
            (fadeStartRemaining - remaining) / FADE_OUT_DURATION_SECONDS,
            0,
            1
        );
        return { phase: 'fade-out', fadeProgress };
    }

    return { phase: 'idle', fadeProgress: 0 };
};

/**
 * Curva cossenoidal suave para fade-out e fade-in em volume linear (0..1).
 */
export const computeSmoothVolume = (
    baseVolume: number,
    progress: number,
    direction: 'out' | 'in'
): number => {
    const safeBase = clamp(baseVolume, 0, 1);
    const clamped = clamp(progress, 0, 1);
    const eased = 0.5 * (1 - Math.cos(Math.PI * clamped));

    const ratio =
        direction === 'out'
            ? 1 - (1 - MIN_FADE_FLOOR_RATIO) * eased
            : FADE_IN_START_RATIO + (1 - FADE_IN_START_RATIO) * eased;

    return clamp(safeBase * ratio, 0, 1);
};
