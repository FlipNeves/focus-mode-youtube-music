import { useEffect, useRef } from 'react';
import { watchDom } from '../services/DomWatcher';

/**
 * Singletons de módulo: createMediaElementSource vincula o <video> de forma
 * permanente na página. Fechar o AudioContext no unmount (ex.: StrictMode ou
 * fechar/reabrir o Modo Foco) silenciaria o player em definitivo.
 */
let sharedAudioCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let sharedSource: MediaElementAudioSourceNode | null = null;
let sharedVideoEl: HTMLVideoElement | null = null;
const sourcesByElement = new WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>();

/** Bins com distribuição logarítmica para fftSize=64 (32 bins), dando movimento às barras agudas */
const LOG_BINS_5 = [1, 3, 6, 11, 18];

/**
 * useVisualizer - Barras de frequência do player
 *
 * Só captura o <video> via createMediaElementSource quando o AudioContext já
 * está em 'running' (após gesto do usuário). Enquanto estiver 'suspended',
 * mantém o fallback animado para nunca silenciar o áudio em autoOpen/atalho.
 */
export const useVisualizer = (visualizerRef: React.RefObject<HTMLDivElement | null>, isEnabled: boolean) => {
    const animationIdRef = useRef<number | null>(null);
    const barsRef = useRef<HTMLDivElement[]>([]);
    const lastValuesRef = useRef<number[]>([]);
    const dataArrayRef = useRef<Uint8Array<ArrayBuffer> | null>(null);

    useEffect(() => {
        let lastFrameTime = 0;
        const targetFPS = 20;
        const frameInterval = 1000 / targetFPS;
        const minChangeThreshold = 0.02;

        const updateBarsCache = () => {
            if (visualizerRef.current) {
                barsRef.current = Array.from(visualizerRef.current.querySelectorAll<HTMLDivElement>('.bar'));
                lastValuesRef.current = new Array(barsRef.current.length).fill(0.1);
            }
        };

        const ensureAudioGraph = (): boolean => {
            const video = document.querySelector<HTMLVideoElement>('video');
            if (!video) return false;
            if (video === sharedVideoEl && sharedAudioCtx?.state === 'running' && sharedSource) return true;

            try {
                if (!sharedAudioCtx) {
                    const AudioContextCtor = window.AudioContext ||
                        (window as unknown as { webkitAudioContext: typeof window.AudioContext }).webkitAudioContext;
                    sharedAudioCtx = new AudioContextCtor();
                    sharedAnalyser = sharedAudioCtx.createAnalyser();
                    sharedAnalyser.fftSize = 64;
                    sharedAnalyser.smoothingTimeConstant = 0.8;
                    sharedAnalyser.connect(sharedAudioCtx.destination);
                }

                if (sharedAudioCtx.state !== 'running') {
                    void sharedAudioCtx.resume().then(() => {
                        if (sharedAudioCtx?.state === 'running') {
                            ensureAudioGraph();
                        }
                    }).catch(() => undefined);
                    return false;
                }

                let source = sourcesByElement.get(video);
                if (!source) {
                    source = sharedAudioCtx.createMediaElementSource(video);
                    sourcesByElement.set(video, source);
                }

                if (sharedSource && sharedSource !== source) {
                    sharedSource.disconnect();
                }
                if (sharedSource !== source) {
                    source.connect(sharedAnalyser!);
                    sharedSource = source;
                }
                sharedVideoEl = video;
                return true;
            } catch {
                return false;
            }
        };

        const hasLiveAnalyser = (): boolean =>
            !!sharedAnalyser &&
            sharedAudioCtx?.state === 'running' &&
            !!sharedSource &&
            !!sharedVideoEl?.isConnected;

        const draw = (timestamp: number) => {
            animationIdRef.current = requestAnimationFrame(draw);

            if (timestamp - lastFrameTime < frameInterval) return;
            lastFrameTime = timestamp;

            if (document.hidden) return;
            if (barsRef.current.length === 0) return;

            const bars = barsRef.current;
            const barCount = bars.length;

            if (hasLiveAnalyser()) {
                const analyser = sharedAnalyser!;
                if (!dataArrayRef.current || dataArrayRef.current.length !== analyser.frequencyBinCount) {
                    dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
                }
                const dataArray = dataArrayRef.current;
                analyser.getByteFrequencyData(dataArray);

                for (let i = 0; i < barCount; i++) {
                    const dataIndex = barCount === LOG_BINS_5.length
                        ? LOG_BINS_5[i]
                        : Math.min(dataArray.length - 1, Math.floor((dataArray.length / barCount) * i));
                    const val = dataArray[dataIndex] || 0;
                    const newScale = Math.max(0.05, (val / 255) * 1.5);
                    const oldScale = lastValuesRef.current[i] || 0.1;

                    if (Math.abs(newScale - oldScale) > minChangeThreshold) {
                        bars[i].style.transform = `scaleY(${newScale})`;
                        lastValuesRef.current[i] = newScale;
                    }
                }
            } else {
                // Fallback animado enquanto o AudioContext não está running
                bars.forEach((bar, i) => {
                    const newScale = 0.2 + Math.random() * 0.8;
                    const oldScale = lastValuesRef.current[i] || 0.1;

                    if (Math.abs(newScale - oldScale) > minChangeThreshold) {
                        bar.style.transform = `scaleY(${newScale})`;
                        lastValuesRef.current[i] = newScale;
                    }
                });
            }
        };

        if (isEnabled) {
            updateBarsCache();
            if (animationIdRef.current === null) {
                animationIdRef.current = requestAnimationFrame(draw);
            }

            const handleGesture = () => {
                if (ensureAudioGraph() && hasLiveAnalyser()) {
                    document.removeEventListener('pointerdown', handleGesture, true);
                    document.removeEventListener('keydown', handleGesture, true);
                }
            };

            const stopWatching = watchDom(() => {
                ensureAudioGraph();
            });

            if (!hasLiveAnalyser()) {
                document.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
                document.addEventListener('keydown', handleGesture, { capture: true, passive: true });
            }

            return () => {
                stopWatching();
                document.removeEventListener('pointerdown', handleGesture, true);
                document.removeEventListener('keydown', handleGesture, true);
                if (animationIdRef.current) {
                    cancelAnimationFrame(animationIdRef.current);
                    animationIdRef.current = null;
                }
            };
        }

        if (animationIdRef.current) {
            cancelAnimationFrame(animationIdRef.current);
            animationIdRef.current = null;
        }
        // Reset das barras quando não está tocando
        if (visualizerRef.current) {
            if (barsRef.current.length === 0) updateBarsCache();

            barsRef.current.forEach((bar, i) => {
                bar.style.transform = 'scaleY(0.1)';
                lastValuesRef.current[i] = 0.1;
            });
        }
    }, [isEnabled, visualizerRef]);
};
