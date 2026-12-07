import { useState, useRef, useEffect } from 'react';
import './styles/index.css';
import UpNext from './UpNext';
import FocusButton from './FocusButton';
import BrowserNavButtons from './BrowserNavButtons';
import { useYTMObserver } from '../../hooks/useYTMObserver';
import { openCurrentArtistPage } from '../../services/NavigationService';
import {
    canEnableVideoMode,
    getAvSelection,
    hasVideoCounterpart,
    isVideoPlaybackActive,
    switchPlayback,
    isPlayerPageOpen,
    setPlayerPageOpen,
} from '../../services/VideoModeService';
import { formatTime } from '../../services';
import { SELECTORS } from '../../constants';
import { sessionService } from '../../services/SessionService';
import { getPreloadedPreferences } from '../../services/PreferencesService';
import { usePreferences } from '../../hooks/usePreferences';
import { useI18n } from '../../hooks/useI18n';

interface HudState {
    kind: 'volume' | 'seek';
    /** Volume (0-100) quando kind=volume */
    value: number;
    /** Texto exibido (ex.: "+10s · 1:23" ou "45%") */
    text: string;
    /** Direção do seek, para escolher o ícone */
    direction?: 'back' | 'forward';
}
import { useVisualizer } from '../../hooks/useVisualizer';
import FocusPlayer from './FocusPlayer';

import PixDonation from './PixDonation';
import Lyrics from './Lyrics';
import { ErrorBoundary } from './ErrorBoundary';

/** Classe aplicada ao body para elevar o <video> nativo acima do overlay */
const VIDEO_MODE_CLASS = 'ytm-focus-video-active';

const FocusMode = () => {
    const [isActive, setIsActive] = useState(false);
    // Letra e vídeo voltam como estavam na última vez (preferência lembrada)
    const [showLyrics, setShowLyrics] = useState(() => getPreloadedPreferences().showLyrics);
    const [showVideo, setShowVideo] = useState(() => getPreloadedPreferences().showVideo);
    const { preferences, update: updatePreferences } = usePreferences();
    const { t } = useI18n();
    const { songInfo, isPlaying, upNextInfo, volume, isLiked, setVolume, toggleLike, seekTo, playPause, next, prev } = useYTMObserver();

    const visualizerRef = useRef<HTMLDivElement>(null);
    useVisualizer(visualizerRef, isPlaying && isActive);

    // Refs para o handler de teclado não precisar re-registrar a cada mudança de estado
    const stateRef = useRef({ volume, currentTimeSec: songInfo.currentTimeSec, duration: songInfo.duration, title: songInfo.title });
    useEffect(() => {
        stateRef.current = { volume, currentTimeSec: songInfo.currentTimeSec, duration: songInfo.duration, title: songInfo.title };
    }, [volume, songInfo.currentTimeSec, songInfo.duration, songInfo.title]);

    // Atalho de teclado da extensão (chrome.commands, via background)
    useEffect(() => sessionService.onFocusToggle(() => setIsActive((prev) => !prev)), []);

    // "Abrir o modo foco quando a música começar": uma vez por página, para
    // não reabrir depois que a pessoa fechar (ajuste de estado no render,
    // padrão do React para reagir a mudanças de props/estado)
    const [autoOpenDone, setAutoOpenDone] = useState(false);
    if (preferences.autoOpenFocus && isPlaying && !autoOpenDone) {
        setAutoOpenDone(true);
        setIsActive(true);
    }

    // HUD de feedback dos atalhos de teclado (volume/seek)
    const [hud, setHud] = useState<HudState | null>(null);
    const hudTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const showHud = (next: HudState) => {
        setHud(next);
        if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
        hudTimeoutRef.current = setTimeout(() => setHud(null), 1200);
    };

    useEffect(() => {
        return () => {
            if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        if (isActive) {
            document.body.style.overflow = 'hidden';

            const handleKeyDown = (e: KeyboardEvent) => {
                const target = e.target as HTMLElement | null;
                const isTyping = target && (
                    target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.isContentEditable
                );
                if (isTyping) return;

                // Diálogo modal aberto (sessão ou PIX): os atalhos do modo foco cedem
                if (document.querySelector('.session-prompt-backdrop, .pix-modal-overlay')) return;

                const { volume, currentTimeSec, duration } = stateRef.current;

                switch (e.key) {
                    case 'Escape':
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        setIsActive(false);
                        break;
                    case ' ':
                        e.preventDefault();
                        e.stopPropagation();
                        playPause();
                        break;
                    case 'ArrowRight': {
                        e.preventDefault();
                        e.stopPropagation();
                        // Duração desconhecida = troca de faixa em andamento: não há posição confiável
                        if (duration <= 0) break;
                        const target = Math.min(duration, currentTimeSec + 10);
                        seekTo(target);
                        showHud({ kind: 'seek', value: 0, text: `+10s · ${formatTime(target)}`, direction: 'forward' });
                        break;
                    }
                    case 'ArrowLeft': {
                        e.preventDefault();
                        e.stopPropagation();
                        if (duration <= 0) break;
                        const target = Math.max(0, currentTimeSec - 10);
                        seekTo(target);
                        showHud({ kind: 'seek', value: 0, text: `-10s · ${formatTime(target)}`, direction: 'back' });
                        break;
                    }
                    case 'ArrowUp': {
                        e.preventDefault();
                        e.stopPropagation();
                        const target = Math.min(100, volume + 5);
                        setVolume(target);
                        showHud({ kind: 'volume', value: target, text: `${target}%` });
                        break;
                    }
                    case 'ArrowDown': {
                        e.preventDefault();
                        e.stopPropagation();
                        const target = Math.max(0, volume - 5);
                        setVolume(target);
                        showHud({ kind: 'volume', value: target, text: `${target}%` });
                        break;
                    }
                }
            };

            document.addEventListener('keydown', handleKeyDown, true);
            return () => {
                document.body.style.overflow = '';
                document.removeEventListener('keydown', handleKeyDown, true);
            };
        } else {
            document.body.style.overflow = '';
        }
    }, [isActive, playPause, seekTo, setVolume]);

    const toggle = () => {
        setIsActive(prev => !prev);
    };

    const toggleLyricsPanel = () => {
        const nextValue = !showLyrics;
        setShowLyrics(nextValue);
        updatePreferences({ showLyrics: nextValue });
    };

    const toggleVideo = () => {
        const nextValue = !showVideo;
        setShowVideo(nextValue);
        updatePreferences({ showVideo: nextValue });
    };

    const handleLyricClick = (targetSeconds: number) => {
        seekTo(targetSeconds);
    };

    const handleArtistClick = () => {
        openCurrentArtistPage(songInfo.artist);
        setIsActive(false);
    };

    // Disponibilidade e estado do vídeo, via sinais do YTM
    const [videoAvailable, setVideoAvailable] = useState(false);
    const [videoActive, setVideoActive] = useState(false);
    useEffect(() => {
        if (!isActive) return;

        const check = () => {
            setVideoAvailable(canEnableVideoMode());
            setVideoActive(isVideoPlaybackActive());
        };

        check();
        const interval = setInterval(check, 1000);
        return () => clearInterval(interval);
    }, [isActive]);

    // Orquestra o modo vídeo: garante o player page aberto (necessário para o
    // <video> e ytmusic-av-toggle renderizarem) e troca para a versão em vídeo.
    useEffect(() => {
        if (!(isActive && showVideo)) return;

        const pageWasOpen = isPlayerPageOpen();
        let everSwitched = false;
        let resumeTimer: ReturnType<typeof setTimeout> | null = null;

        // A troca pela fila reinicia a faixa: volta à posição anterior, mas só
        // se ainda for a mesma música e a posição couber nela.
        const resumeAfterSwitch = (resumeAt: number) => {
            const titleAtSwitch = stateRef.current.title;
            const titleInPage = document.querySelector(SELECTORS.TITLE)?.textContent?.trim() || '';
            if (resumeAt <= 3 || titleInPage !== titleAtSwitch) return;

            if (resumeTimer) clearTimeout(resumeTimer);
            resumeTimer = setTimeout(() => {
                resumeTimer = null;
                const { title, duration } = stateRef.current;
                if (title === titleAtSwitch && resumeAt < duration - 1) {
                    seekTo(resumeAt);
                }
            }, 2000);
        };

        const enforce = () => {
            if (!isPlayerPageOpen()) setPlayerPageOpen(true);
            if (isVideoPlaybackActive()) return;

            // Av-toggle já em "Vídeo" = troca pedida, stream carregando
            if (getAvSelection() === 'video') return;

            if (hasVideoCounterpart() && canEnableVideoMode()) {
                const resumeAt = stateRef.current.currentTimeSec;
                const method = switchPlayback('video');
                if (method) everSwitched = true;
                if (method === 'queue') resumeAfterSwitch(resumeAt);
            }
        };

        enforce();
        // Mantém o vídeo ao trocar de faixa (o autoplay pode voltar para áudio)
        const interval = setInterval(enforce, 2000);

        return () => {
            clearInterval(interval);
            if (resumeTimer) {
                clearTimeout(resumeTimer);
                resumeTimer = null;
            }
            if (everSwitched && isVideoPlaybackActive()) {
                const resumeAt = stateRef.current.currentTimeSec;
                const method = switchPlayback('audio');
                if (method === 'queue') resumeAfterSwitch(resumeAt);
            }
            if (!pageWasOpen) setPlayerPageOpen(false);
        };
    }, [isActive, showVideo, seekTo]);

    // Eleva o <video> nativo do YTM para o slot da capa quando o modo vídeo está ativo.
    // O player continua intocado — só posicionamos o elemento por cima do overlay
    // via CSS vars; remover a classe restaura tudo.
    useEffect(() => {
        const root = document.documentElement;
        const clear = () => {
            document.body.classList.remove(VIDEO_MODE_CLASS);
            ['top', 'left', 'width', 'height'].forEach((key) =>
                root.style.removeProperty(`--focus-video-${key}`)
            );
        };

        // Só eleva quando o vídeo está de fato renderizando (evita bloco cinza)
        if (!(isActive && showVideo && videoActive)) {
            clear();
            return;
        }

        document.body.classList.add(VIDEO_MODE_CLASS);

        // z-index só se aplica a elementos posicionados
        const pageEl = document.querySelector<HTMLElement>(SELECTORS.PLAYER_PAGE);
        const pageWasStatic = pageEl ? getComputedStyle(pageEl).position === 'static' : false;
        if (pageEl && pageWasStatic) {
            pageEl.style.position = 'relative';
        }

        const syncPosition = () => {
            const slot = document.querySelector('#focus-overlay .focus-album-container');
            const video = document.querySelector(SELECTORS.PLAYER_VIDEO);
            if (!slot || !video) return;
            const rect = slot.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;

            root.style.setProperty('--focus-video-width', `${Math.round(rect.width)}px`);
            root.style.setProperty('--focus-video-height', `${Math.round(rect.height)}px`);

            if (!root.style.getPropertyValue('--focus-video-top')) {
                root.style.setProperty('--focus-video-top', '0px');
                root.style.setProperty('--focus-video-left', '0px');
            }

            // O position:fixed do <video> é relativo a um ancestral com transform,
            // não à viewport: aplica o alvo, mede o desvio real e compensa.
            const current = video.getBoundingClientRect();
            const currentTop = parseFloat(root.style.getPropertyValue('--focus-video-top')) || 0;
            const currentLeft = parseFloat(root.style.getPropertyValue('--focus-video-left')) || 0;
            const offsetX = current.left - currentLeft;
            const offsetY = current.top - currentTop;
            root.style.setProperty('--focus-video-top', `${Math.round(rect.top - offsetY)}px`);
            root.style.setProperty('--focus-video-left', `${Math.round(rect.left - offsetX)}px`);
        };

        syncPosition();
        const raf1 = requestAnimationFrame(() => requestAnimationFrame(syncPosition));

        const slot = document.querySelector('#focus-overlay .focus-album-container');
        const resizeObserver = slot ? new ResizeObserver(syncPosition) : null;
        if (slot && resizeObserver) resizeObserver.observe(slot);

        const lyricsEl = document.querySelector('#focus-overlay .focus-lyrics');
        lyricsEl?.addEventListener('transitionend', syncPosition);
        window.addEventListener('resize', syncPosition);

        return () => {
            cancelAnimationFrame(raf1);
            resizeObserver?.disconnect();
            lyricsEl?.removeEventListener('transitionend', syncPosition);
            window.removeEventListener('resize', syncPosition);
            if (pageEl && pageWasStatic) {
                pageEl.style.position = '';
            }
            clear();
        };
    }, [isActive, showVideo, videoActive]);

    return (
        <>
            <BrowserNavButtons />
            <FocusButton onClick={toggle} />
            {isActive && (
                <ErrorBoundary onClose={() => setIsActive(false)}>
                    <div id="focus-overlay" className={`visible ${isPlaying ? 'is-playing' : ''}`}>
                        <button className="focus-close-btn" title={t('closeFocusTitle')} aria-label={t('closeFocusAria')} onClick={toggle}>
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                            </svg>
                        </button>

                        <Lyrics
                            title={songInfo.title}
                            artist={songInfo.artist}
                            isVisible={showLyrics}
                            currentTime={songInfo.currentTimeSec}
                            duration={songInfo.duration}
                            onLineClick={handleLyricClick}
                        />

                        <FocusPlayer
                            visualizerRef={visualizerRef}
                            songInfo={songInfo}
                            isPlaying={isPlaying}
                            volume={volume}
                            isLiked={isLiked}
                            onVolumeChange={setVolume}
                            onLike={toggleLike}
                            onSeek={seekTo}
                            onPlayPause={playPause}
                            onNext={next}
                            onPrev={prev}
                            onArtistClick={handleArtistClick}
                            showLyrics={showLyrics}
                            onToggleLyrics={toggleLyricsPanel}
                            canToggleVideo={videoAvailable}
                            showVideo={showVideo}
                            onToggleVideo={toggleVideo}
                        />

                        <UpNext {...upNextInfo} />

                        {hud && (
                            <div className="focus-hud" role="status" aria-live="polite">
                                {hud.kind === 'volume' ? (
                                    <>
                                        <svg viewBox="0 0 24 24" aria-hidden="true">
                                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                                        </svg>
                                        <div className="focus-hud-bar" aria-hidden="true">
                                            <div className="focus-hud-bar-fill" style={{ width: `${hud.value}%` }} />
                                        </div>
                                        <span>{hud.text}</span>
                                    </>
                                ) : (
                                    <>
                                        {hud.direction === 'back' ? (
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <path d="M11 18V6l-8.5 6 8.5 6zm.5-6l8.5 6V6l-8.5 6z" />
                                            </svg>
                                        ) : (
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <path d="M4 18l8.5-6L4 6v12zm9-12v12l8.5-6L13 6z" />
                                            </svg>
                                        )}
                                        <span>{hud.text}</span>
                                    </>
                                )}
                            </div>
                        )}

                        <p className="focus-shortcuts-hint" aria-hidden="true">
                            {t('shortcutsHint')}
                        </p>

                        <PixDonation />
                    </div>
                </ErrorBoundary>
            )}
        </>
    );
};

export default FocusMode;


