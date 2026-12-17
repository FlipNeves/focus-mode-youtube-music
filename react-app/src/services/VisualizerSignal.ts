/**
 * VisualizerSignal - Detecção de silêncio no AnalyserNode e fallback orgânico
 *
 * Em faixas protegidas por DRM/EME ou fluxos cross-origin no YouTube Music,
 * `createMediaElementSource` pode conectar com sucesso mas retornar todos os
 * bins FFT zerados. Este módulo detecta quadros silenciosos consecutivos
 * enquanto o áudio toca e alterna suavemente para barras animadas orgânicas.
 */

/** Bins com distribuição logarítmica para fftSize=64 (32 bins), dando movimento às barras agudas */
export const LOG_BINS_5 = [1, 3, 6, 11, 18] as const;

/** Quadros consecutivos zerados (~600ms a 20 FPS) antes de acionar fallback animado */
export const SILENT_FRAME_THRESHOLD = 12;

export type VisualizerSignalMode = 'live' | 'fallback' | 'idle';

/** Retorna true quando todos os bins da leitura FFT estão zerados */
export const isFrequencyDataSilent = (data: ArrayLike<number>): boolean => {
    for (let i = 0; i < data.length; i++) {
        if (data[i] > 0) return false;
    }
    return true;
};

/**
 * Gera escalas suaves em [0.16, 1.0] usando ondas senoidais combinadas e
 * ênfase central para o modo fallback do visualizador.
 */
export const computeFallbackBarScales = (
    barCount: number,
    timestampMs: number,
    prevScales?: readonly number[]
): number[] => {
    if (barCount <= 0) return [];

    const t = timestampMs * 0.001;
    const center = (barCount - 1) / 2;
    const scales: number[] = [];

    for (let i = 0; i < barCount; i++) {
        const distFromCenter = center > 0 ? Math.abs(i - center) / center : 0;
        const envelope = 1 - distFromCenter * 0.22;

        const wave1 = Math.sin(t * (3.1 + i * 0.45) + i * 1.15);
        const wave2 = Math.sin(t * (5.3 - i * 0.3) + i * 2.35) * 0.55;
        const wave3 = Math.cos(t * 1.9 + i * 0.85) * 0.35;

        const normalized = (wave1 + wave2 + wave3 + 1.9) / 3.8;
        const target = Math.min(1.0, Math.max(0.16, (0.2 + normalized * 0.78) * envelope));
        const prev = prevScales?.[i];
        const blended = typeof prev === 'number' && Number.isFinite(prev)
            ? prev * 0.35 + target * 0.65
            : target;

        scales.push(Math.min(1.0, Math.max(0.16, blended)));
    }

    return scales;
};

/**
 * Rastreador de quadros silenciosos: alterna para 'fallback' após `threshold`
 * quadros zerados durante reprodução audível e retorna imediatamente para 'live'
 * assim que qualquer bin não-nulo voltar a chegar.
 */
export const createVisualizerSignalTracker = (threshold = SILENT_FRAME_THRESHOLD) => {
    let silentFrames = 0;

    return {
        next(data: ArrayLike<number>, isAudiblyPlaying: boolean): VisualizerSignalMode {
            if (!isFrequencyDataSilent(data)) {
                silentFrames = 0;
                return 'live';
            }

            if (!isAudiblyPlaying) {
                silentFrames = 0;
                return 'idle';
            }

            silentFrames += 1;
            return silentFrames >= threshold ? 'fallback' : 'live';
        },
        reset(): void {
            silentFrames = 0;
        },
    };
};
