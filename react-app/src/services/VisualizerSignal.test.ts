import { describe, it, expect } from 'vitest';
import {
    SILENT_FRAME_THRESHOLD,
    computeFallbackBarScales,
    createVisualizerSignalTracker,
    isFrequencyDataSilent,
} from './VisualizerSignal';

describe('VisualizerSignal', () => {
    it('detecta corretamente quadros FFT totalmente zerados vs com sinal', () => {
        expect(isFrequencyDataSilent(new Uint8Array([0, 0, 0, 0]))).toBe(true);
        expect(isFrequencyDataSilent(new Uint8Array([0, 0, 12, 0]))).toBe(false);
    });

    it('alterna para fallback após quadros silenciosos consecutivos enquanto toca e volta ao vivo ao receber sinal', () => {
        const tracker = createVisualizerSignalTracker();
        const silent = new Uint8Array(32);
        const active = new Uint8Array(32);
        active[3] = 96;

        for (let i = 0; i < SILENT_FRAME_THRESHOLD - 1; i++) {
            expect(tracker.next(silent, true)).toBe('live');
        }

        expect(tracker.next(silent, true)).toBe('fallback');
        expect(tracker.next(silent, true)).toBe('fallback');

        expect(tracker.next(active, true)).toBe('live');
        expect(tracker.next(silent, true)).toBe('live');
    });

    it('retorna idle quando pausado ou mutado sem ativar fallback', () => {
        const tracker = createVisualizerSignalTracker();
        const silent = new Uint8Array(32);

        for (let i = 0; i < SILENT_FRAME_THRESHOLD + 5; i++) {
            expect(tracker.next(silent, false)).toBe('idle');
        }
        expect(tracker.next(silent, true)).toBe('live');
    });

    it('gera escalas orgânicas suaves dentro de [0.16, 1.0] que variam no tempo', () => {
        const s1 = computeFallbackBarScales(5, 1000);
        const s2 = computeFallbackBarScales(5, 1450, s1);

        expect(s1).toHaveLength(5);
        expect(s2).toHaveLength(5);
        for (const val of [...s1, ...s2]) {
            expect(Number.isFinite(val)).toBe(true);
            expect(val).toBeGreaterThanOrEqual(0.16);
            expect(val).toBeLessThanOrEqual(1.0);
        }
        expect(s2.some((val, idx) => Math.abs(val - s1[idx]) > 0.01)).toBe(true);
    });
});
