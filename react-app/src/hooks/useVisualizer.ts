import { useEffect, useRef } from 'react';
import { SELECTORS } from '../constants';
import { watchDom } from '../services/DomWatcher';
import {
    LOG_BINS_5,
    computeFallbackBarScales,
    createVisualizerSignalTracker,
} from '../services/VisualizerSignal';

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

const getPlayerVideo = (): HTMLVideoElement | null =>
    document.querySelector<HTMLVideoElement>(SELECTORS.PLAYER_VIDEO) ||
    document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);

/**
 * useVisualizer - Barras de frequência do player
 *
 * Só captura o <video> via createMediaElementSource quando o AudioContext já
 * está em 'running' (após gesto do usuário). Enquanto estiver 'suspended', ou
 * quando o stream retorna apenas zeros (DRM/EME/CORS), mantém o fallback
 * animado orgânico sem silenciar o áudio.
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
        const signalTracker = createVisualizerSignalTracker();

        const updateBarsCache = () => {
            if (visualizerRef.current) {
                barsRef.current = Array.from(visualizerRef.current.querySelectorAll<HTMLDivElement>('.bar'));
                lastValuesRef.current = new Array(barsRef.current.length).fill(0.1);
            }
        };

        const applyScales = (scales: readonly number[]) => {
            const bars = barsRef.current;
            for (let i = 0; i < bars.length; i++) {
                const newScale = scales[i] ?? 0.1;
                const oldScale = lastValuesRef.current[i] ?? 0.1;
                if (Math.abs(newScale - oldScale) > minChangeThreshold) {
                    bars[i].style.transform = `scaleY(${newScale})`;
                    lastValuesRef.current[i] = newScale;
                }
            }
        };

        const hasLiveAnalyser = (): boolean =>
            !!sharedAnalyser &&
            sharedAudioCtx?.state === 'running' &&
            !!sharedSource &&
            !!sharedVideoEl?.isConnected;

        const handleGesture = () => {
            if (ensureAudioGraph() && hasLiveAnalyser()) {
                document.removeEventListener('pointerdown', handleGesture, true);
                document.removeEventListener('keydown', handleGesture, true);
            }
        };

        const attachGestureListeners = () => {
            document.addEventListener('pointerdown', handleGesture, { capture: true, passive: true });
            document.addEventListener('keydown', handleGesture, { capture: true, passive: true });
        };

        const handleAudioCtxStateChange = () => {
            if (sharedAudioCtx && sharedAudioCtx.state !== 'running') {
                attachGestureListeners();
            }
        };

        const ensureAudioGraph = (): boolean => {
            const video = getPlayerVideo();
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

        const draw = (timestamp: number) => {
            animationIdRef.current = requestAnimationFrame(draw);

            if (timestamp - lastFrameTime < frameInterval) return;
            lastFrameTime = timestamp;

            if (document.hidden) return;
            if (barsRef.current.length === 0 || !barsRef.current[0]?.isConnected) {
                updateBarsCache();
                if (barsRef.current.length === 0) return;
            }

            const barCount = barsRef.current.length;
            const video = sharedVideoEl?.isConnected ? sharedVideoEl : getPlayerVideo();
            const isAudiblyPlaying =
                !!video && !video.paused && !video.ended && !video.muted && video.volume > 0 && video.readyState >= 2;

            if (hasLiveAnalyser()) {
                const analyser = sharedAnalyser!;
                if (!dataArrayRef.current || dataArrayRef.current.length !== analyser.frequencyBinCount) {
                    dataArrayRef.current = new Uint8Array(analyser.frequencyBinCount);
                }
                const dataArray = dataArrayRef.current;
                analyser.getByteFrequencyData(dataArray);

                const mode = signalTracker.next(dataArray, isAudiblyPlaying);
                if (mode === 'live') {
                    const liveScales: number[] = [];
                    for (let i = 0; i < barCount; i++) {
                        const dataIndex = barCount === LOG_BINS_5.length
                            ? LOG_BINS_5[i]
                            : Math.min(dataArray.length - 1, Math.floor((dataArray.length / barCount) * i));
                        const val = dataArray[dataIndex] || 0;
                        liveScales.push(Math.max(0.05, (val / 255) * 1.5));
                    }
                    applyScales(liveScales);
                } else if (mode === 'fallback') {
                    applyScales(computeFallbackBarScales(barCount, timestamp, lastValuesRef.current));
                } else {
                    applyScales(new Array(barCount).fill(0.08));
                }
            } else {
                signalTracker.reset();
                if (!video || (!video.muted && video.volume > 0)) {
                    applyScales(computeFallbackBarScales(barCount, timestamp, lastValuesRef.current));
                } else {
                    applyScales(new Array(barCount).fill(0.08));
                }
            }
        };

        if (isEnabled) {
            updateBarsCache();
            if (animationIdRef.current === null) {
                animationIdRef.current = requestAnimationFrame(draw);
            }

            const stopWatching = watchDom(() => {
                ensureAudioGraph();
            });

            ensureAudioGraph();
            const ctxWithListener = sharedAudioCtx;
            ctxWithListener?.addEventListener('statechange', handleAudioCtxStateChange);

            if (!hasLiveAnalyser()) {
                attachGestureListeners();
            }

            return () => {
                stopWatching();
                signalTracker.reset();
                ctxWithListener?.removeEventListener('statechange', handleAudioCtxStateChange);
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
            if (barsRef.current.length === 0 || !barsRef.current[0]?.isConnected) {
                updateBarsCache();
            }

            barsRef.current.forEach((bar, i) => {
                bar.style.transform = 'scaleY(0.1)';
                lastValuesRef.current[i] = 0.1;
            });
        }
    }, [isEnabled, visualizerRef]);
};
