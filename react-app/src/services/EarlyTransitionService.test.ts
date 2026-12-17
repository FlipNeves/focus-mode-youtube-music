import { describe, expect, it } from 'vitest';
import {
    computeSmoothVolume,
    evaluateTransitionPhase,
    FADE_IN_START_RATIO,
    FADE_OUT_DURATION_SECONDS,
    MIN_FADE_FLOOR_RATIO,
} from './EarlyTransitionService';

describe('EarlyTransitionService', () => {
    const baseParams = {
        currentTime: 100,
        duration: 180,
        leadSeconds: 5,
        repeatMode: 'off' as const,
        isPaused: false,
        alreadySkipped: false,
    };

    it('retorna idle longe do fim da faixa', () => {
        expect(evaluateTransitionPhase(baseParams)).toEqual({ phase: 'idle', fadeProgress: 0 });
    });

    it('retorna fade-out com progresso proporcional antes do salto', () => {
        const halfFadeRemaining = 5 + FADE_OUT_DURATION_SECONDS / 2;
        const result = evaluateTransitionPhase({
            ...baseParams,
            currentTime: 180 - halfFadeRemaining,
        });
        expect(result.phase).toBe('fade-out');
        expect(result.fadeProgress).toBeCloseTo(0.5, 4);
    });

    it('retorna skip quando falta <= leadSeconds para acabar', () => {
        expect(
            evaluateTransitionPhase({
                ...baseParams,
                currentTime: 175.2,
            })
        ).toEqual({ phase: 'skip', fadeProgress: 1 });
    });

    it('respeita guards (desligado, pausa, repeat-one, faixa curta, início da faixa, já pulada)', () => {
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 176, leadSeconds: 0 }).phase).toBe('idle');
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 176, isPaused: true }).phase).toBe('idle');
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 176, repeatMode: 'one' }).phase).toBe('idle');
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 176, alreadySkipped: true }).phase).toBe('idle');
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 18, duration: 22 }).phase).toBe('idle');
        expect(evaluateTransitionPhase({ ...baseParams, currentTime: 3, duration: 180 }).phase).toBe('idle');
    });

    it('calcula volume suave monotônico para fade-out e fade-in', () => {
        const outStart = computeSmoothVolume(0.8, 0, 'out');
        const outMid = computeSmoothVolume(0.8, 0.5, 'out');
        const outEnd = computeSmoothVolume(0.8, 1, 'out');

        expect(outStart).toBeCloseTo(0.8, 5);
        expect(outMid).toBeLessThan(outStart);
        expect(outMid).toBeGreaterThan(outEnd);
        expect(outEnd).toBeCloseTo(0.8 * MIN_FADE_FLOOR_RATIO, 5);

        const inStart = computeSmoothVolume(0.8, 0, 'in');
        const inMid = computeSmoothVolume(0.8, 0.5, 'in');
        const inEnd = computeSmoothVolume(0.8, 1, 'in');

        expect(inStart).toBeCloseTo(0.8 * FADE_IN_START_RATIO, 5);
        expect(inMid).toBeGreaterThan(inStart);
        expect(inMid).toBeLessThan(inEnd);
        expect(inEnd).toBeCloseTo(0.8, 5);
    });
});
