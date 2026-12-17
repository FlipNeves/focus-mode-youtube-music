import { useState, useRef, useEffect, useCallback } from 'react';
import './styles/index.css';
import UpNext from './UpNext';
import FocusButton from './FocusButton';
import BrowserNavButtons from './BrowserNavButtons';
import { useYTMObserver } from '../../hooks/useYTMObserver';
import { openCurrentArtistPage } from '../../services/NavigationService';
import { getSidebarPlaylists, openSidebarPlaylist } from '../../services/PlaylistService';
import {
    canEnableVideoMode,
    getAvSelection,
    hasVideoCounterpart,
    isVideoPlaybackActive,
    switchPlayback,
    isPlayerPageOpen,
    setPlayerPageOpen,
} from '../../services/VideoModeService';
import { formatTime, nextRepeatMode } from '../../services';
import { SELECTORS } from '../../constants';
import { sessionService } from '../../services/SessionService';
import { getPreloadedPreferences } from '../../services/PreferencesService';
import { usePreferences } from '../../hooks/usePreferences';
import { useI18n } from '../../hooks/useI18n';
import { useVisualizer } from '../../hooks/useVisualizer';
import { isDocumentPiPSupported, useDocumentPiP } from '../../hooks/useDocumentPiP';
import FocusPlayer from './FocusPlayer';
import PixDonation from './PixDonation';
import Lyrics from './Lyrics';
import QuickSettingsPopover from './QuickSettingsPopover';
import ShortcutsModal from './ShortcutsModal';
import FocusClock from './FocusClock';
import CommandPalette from './CommandPalette';
import MiniPlayerPiP, { PIP_STYLES } from './MiniPlayerPiP';
import { ErrorBoundary } from './ErrorBoundary';

interface HudState {
    kind: 'volume' | 'seek' | 'status';
    value: number;
    text: string;
    direction?: 'back' | 'forward';
}

const VIDEO_MODE_CLASS = 'ytm-focus-video-active';
const IDLE_TIMEOUT_MS = 4000;
const FOCUS_ENTER_MS = 650;
const FOCUS_EXIT_MS = 380;

const FocusMode = () => {
    const [isActive, setIsActive] = useState(false);
    const [prevActive, setPrevActive] = useState(false);
    const [isRendered, setIsRendered] = useState(false);
    const [isEntering, setIsEntering] = useState(false);
    const [isIdle, setIsIdle] = useState(false);
    const overlayRef = useRef<HTMLDivElement>(null);

    if (isActive !== prevActive) {
        setPrevActive(isActive);
        if (isActive) {
            setIsRendered(true);
            setIsEntering(true);
        } else {
            setIsEntering(false);
        }
    }
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [karaokeMode, setKaraokeMode] = useState(false);
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [activeLyricLine, setActiveLyricLine] = useState<string | null>(null);
    const enteredFullscreenRef = useRef(false);

    const [showLyrics, setShowLyrics] = useState(() => getPreloadedPreferences().showLyrics);
    const [showVideo, setShowVideo] = useState(() => getPreloadedPreferences().showVideo);
    const { preferences, update: updatePreferences } = usePreferences();
    const { t } = useI18n();
    const {
        songInfo,
        isPlaying,
        upNextInfo,
        volume,
        isMuted,
        isLiked,
        repeatMode,
        isShuffled,
        setVolume,
        toggleMute,
        toggleLike,
        cycleRepeat,
        shuffle,
        seekTo,
        playPause,
        next,
        prev,
    } = useYTMObserver();

    const visualizerRef = useRef<HTMLDivElement>(null);
    useVisualizer(visualizerRef, isPlaying && isActive);

    useEffect(() => {
        document.documentElement.classList.toggle('fmp-is-playing', isPlaying);
        return () => {
            document.documentElement.classList.remove('fmp-is-playing');
        };
    }, [isPlaying]);

    useEffect(() => {
        document.documentElement.classList.toggle('fmp-focus-open', isActive);
        if (isActive) {
            window.dispatchEvent(new CustomEvent('fmp:focus-opened'));
        }
        return () => {
            document.documentElement.classList.remove('fmp-focus-open');
        };
    }, [isActive]);

    useEffect(() => {
        if (!isActive || !isEntering) return;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const delay = reduced ? 0 : FOCUS_ENTER_MS;
        const timer = window.setTimeout(() => setIsEntering(false), delay);
        return () => window.clearTimeout(timer);
    }, [isActive, isEntering]);

    useEffect(() => {
        if (isActive || !isRendered) return;
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const delay = reduced ? 0 : FOCUS_EXIT_MS;
        const timer = window.setTimeout(() => setIsRendered(false), delay);
        return () => window.clearTimeout(timer);
    }, [isActive, isRendered]);

    const [autoOpenDone, setAutoOpenDone] = useState(false);
    if (preferences.autoOpenFocus && isPlaying && !autoOpenDone) {
        setAutoOpenDone(true);
        setIsActive(true);
    }

    const [hud, setHud] = useState<HudState | null>(null);
    const hudTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const showHud = useCallback((nextHud: HudState) => {
        setHud(nextHud);
        if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
        hudTimeoutRef.current = setTimeout(() => setHud(null), 1600);
    }, []);

    useEffect(() => {
        return () => {
            if (hudTimeoutRef.current) clearTimeout(hudTimeoutRef.current);
        };
    }, []);

    const pipSupported = isDocumentPiPSupported();
    const pipTitle = `${songInfo.title || t('defaultTitle')} · ${songInfo.artist || t('defaultArtist')}`;
    const { isPiPOpen, pipContainer, openPiP, closePiP } = useDocumentPiP(
        pipTitle,
        songInfo.albumArt || songInfo.title
    );

    const togglePiP = useCallback(() => {
        if (isPiPOpen) {
            closePiP();
        } else {
            void openPiP(pipTitle, PIP_STYLES);
        }
    }, [isPiPOpen, closePiP, openPiP, pipTitle]);

    useEffect(() => {
        const handleFullscreenChange = () => {
            const active = !!document.fullscreenElement;
            setIsFullscreen(active);
            if (!active) {
                enteredFullscreenRef.current = false;
            }
        };
        document.addEventListener('fullscreenchange', handleFullscreenChange);
        return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
    }, []);

    const exitFullscreenIfEntered = useCallback(() => {
        if (enteredFullscreenRef.current && document.fullscreenElement) {
            enteredFullscreenRef.current = false;
            void document.exitFullscreen().catch(() => undefined);
        }
    }, []);

    const toggleFullscreen = useCallback(() => {
        if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => undefined);
        } else {
            void document.documentElement.requestFullscreen?.()
                .then(() => { enteredFullscreenRef.current = true; })
                .catch(() => undefined);
        }
    }, []);

    const toggle = useCallback(() => {
        setIsActive((prev) => {
            if (prev) {
                setIsIdle(false);
                setPaletteOpen(false);
                setShortcutsOpen(false);
                exitFullscreenIfEntered();
            }
            return !prev;
        });
    }, [exitFullscreenIfEntered]);

    useEffect(() => sessionService.onFocusToggle(toggle), [toggle]);

    useEffect(() => {
        const handleOpenPalette = () => setPaletteOpen(true);
        const handleToggleFocus = () => toggle();
        window.addEventListener('fmp:open-palette', handleOpenPalette);
        window.addEventListener('fmp:toggle-focus', handleToggleFocus);
        return () => {
            window.removeEventListener('fmp:open-palette', handleOpenPalette);
            window.removeEventListener('fmp:toggle-focus', handleToggleFocus);
        };
    }, [toggle]);

    // Atalho global Ctrl+K / Cmd+K funciona em qualquer página do YouTube Music
    useEffect(() => {
        const handleGlobalPalette = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
                if (document.querySelector('.session-prompt-backdrop, .pix-modal-overlay, .fmp-settings-modal-backdrop, .fmp-reload-modal-backdrop')) return;
                e.preventDefault();
                e.stopPropagation();
                setPaletteOpen((prevOpen) => !prevOpen);
            }
        };
        document.addEventListener('keydown', handleGlobalPalette, true);
        return () => document.removeEventListener('keydown', handleGlobalPalette, true);
    }, []);

    const toggleLyricsPanel = useCallback(() => {
        setShowLyrics((prev) => {
            const nextValue = !prev;
            updatePreferences({ showLyrics: nextValue });
            if (!nextValue) setKaraokeMode(false);
            return nextValue;
        });
    }, [updatePreferences]);

    const toggleVideo = useCallback(() => {
        setShowVideo((prev) => {
            const nextValue = !prev;
            updatePreferences({ showVideo: nextValue });
            return nextValue;
        });
    }, [updatePreferences]);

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

    const stateRef = useRef({
        volume,
        isMuted,
        repeatMode,
        videoAvailable,
        currentTimeSec: songInfo.currentTimeSec,
        duration: songInfo.duration,
        title: songInfo.title,
    });
    useEffect(() => {
        stateRef.current = {
            volume,
            isMuted,
            repeatMode,
            videoAvailable,
            currentTimeSec: songInfo.currentTimeSec,
            duration: songInfo.duration,
            title: songInfo.title,
        };
    }, [volume, isMuted, repeatMode, videoAvailable, songInfo.currentTimeSec, songInfo.duration, songInfo.title]);

    const tRef = useRef(t);
    useEffect(() => {
        tRef.current = t;
    }, [t]);

    useEffect(() => {
        if (!isActive) return;

        let idleTimer: ReturnType<typeof setTimeout> | null = null;
        const scheduleIdle = () => {
            if (idleTimer) clearTimeout(idleTimer);
            idleTimer = setTimeout(() => {
                if (!document.querySelector('.session-prompt-backdrop, .pix-modal-overlay, .command-palette-backdrop, .focus-shortcuts-backdrop, .fmp-settings-modal-backdrop, .fmp-reload-modal-backdrop, .focus-settings-popover')) {
                    setIsIdle(true);
                }
            }, IDLE_TIMEOUT_MS);
        };

        const handleActivity = () => {
            setIsIdle(false);
            scheduleIdle();
        };

        const handleViewportChange = () => {
            if (overlayRef.current) {
                overlayRef.current.scrollTop = 0;
                overlayRef.current.scrollLeft = 0;
            }
            handleActivity();
        };

        scheduleIdle();
        window.addEventListener('mousemove', handleActivity, { passive: true });
        window.addEventListener('pointerdown', handleActivity, { passive: true });
        window.addEventListener('keydown', handleActivity, { passive: true });
        window.addEventListener('wheel', handleActivity, { passive: true });
        window.addEventListener('resize', handleViewportChange, { passive: true });
        document.addEventListener('fullscreenchange', handleViewportChange);

        return () => {
            if (idleTimer) clearTimeout(idleTimer);
            window.removeEventListener('mousemove', handleActivity);
            window.removeEventListener('pointerdown', handleActivity);
            window.removeEventListener('keydown', handleActivity);
            window.removeEventListener('wheel', handleActivity);
            window.removeEventListener('resize', handleViewportChange);
            document.removeEventListener('fullscreenchange', handleViewportChange);
        };
    }, [isActive]);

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

                if (document.querySelector('.session-prompt-backdrop, .pix-modal-overlay, .command-palette-backdrop, .focus-shortcuts-backdrop, .fmp-settings-modal-backdrop, .fmp-reload-modal-backdrop')) {
                    return;
                }

                const { volume, isMuted, repeatMode, videoAvailable, currentTimeSec, duration } = stateRef.current;
                const tr = tRef.current;

                if (e.ctrlKey || e.metaKey || e.altKey) return;

                switch (e.key) {
                    case 'Escape':
                        e.preventDefault();
                        e.stopPropagation();
                        e.stopImmediatePropagation();
                        setIsIdle(false);
                        setPaletteOpen(false);
                        setShortcutsOpen(false);
                        exitFullscreenIfEntered();
                        setIsActive(false);
                        break;
                    case '?':
                        e.preventDefault();
                        e.stopPropagation();
                        setShortcutsOpen((prevOpen) => !prevOpen);
                        break;
                    case ' ':
                        e.preventDefault();
                        e.stopPropagation();
                        playPause();
                        break;
                    case '/':
                        e.preventDefault();
                        e.stopPropagation();
                        setPaletteOpen(true);
                        break;
                    case 'ArrowRight': {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.shiftKey) {
                            next();
                            break;
                        }
                        if (duration <= 0) break;
                        const seekTarget = Math.min(duration, currentTimeSec + 10);
                        seekTo(seekTarget);
                        showHud({ kind: 'seek', value: 0, text: `+10s · ${formatTime(seekTarget)}`, direction: 'forward' });
                        break;
                    }
                    case 'ArrowLeft': {
                        e.preventDefault();
                        e.stopPropagation();
                        if (e.shiftKey) {
                            prev();
                            break;
                        }
                        if (duration <= 0) break;
                        const seekTarget = Math.max(0, currentTimeSec - 10);
                        seekTo(seekTarget);
                        showHud({ kind: 'seek', value: 0, text: `-10s · ${formatTime(seekTarget)}`, direction: 'back' });
                        break;
                    }
                    case 'ArrowUp': {
                        e.preventDefault();
                        e.stopPropagation();
                        const nextVol = Math.min(100, volume + 5);
                        setVolume(nextVol);
                        showHud({ kind: 'volume', value: nextVol, text: `${nextVol}%` });
                        break;
                    }
                    case 'ArrowDown': {
                        e.preventDefault();
                        e.stopPropagation();
                        const nextVol = Math.max(0, volume - 5);
                        setVolume(nextVol);
                        showHud({ kind: 'volume', value: nextVol, text: `${nextVol}%` });
                        break;
                    }
                    case 'm':
                    case 'M': {
                        e.preventDefault();
                        e.stopPropagation();
                        const willMute = !(isMuted || volume === 0);
                        toggleMute();
                        showHud({
                            kind: 'volume',
                            value: willMute ? 0 : volume,
                            text: willMute ? tr('muted') : `${volume}%`,
                        });
                        break;
                    }
                    case 'l':
                    case 'L':
                        e.preventDefault();
                        e.stopPropagation();
                        toggleLyricsPanel();
                        break;
                    case 'v':
                    case 'V':
                        if (videoAvailable) {
                            e.preventDefault();
                            e.stopPropagation();
                            toggleVideo();
                        }
                        break;
                    case 's':
                    case 'S':
                        e.preventDefault();
                        e.stopPropagation();
                        shuffle();
                        showHud({ kind: 'status', value: 0, text: tr('hudShuffled') });
                        break;
                    case 'r':
                    case 'R': {
                        e.preventDefault();
                        e.stopPropagation();
                        const nextMode = nextRepeatMode(repeatMode);
                        cycleRepeat();
                        const label = nextMode === 'one'
                            ? tr('repeatOne')
                            : nextMode === 'all'
                                ? tr('repeatAll')
                                : tr('repeatOff');
                        showHud({ kind: 'status', value: 0, text: label });
                        break;
                    }
                    case 'f':
                    case 'F':
                        e.preventDefault();
                        e.stopPropagation();
                        toggleFullscreen();
                        break;
                    case 'i':
                    case 'I':
                        if (pipSupported) {
                            e.preventDefault();
                            e.stopPropagation();
                            togglePiP();
                        }
                        break;
                    case 'n':
                    case 'N':
                        e.preventDefault();
                        e.stopPropagation();
                        next();
                        break;
                    case 'p':
                    case 'P':
                        e.preventDefault();
                        e.stopPropagation();
                        prev();
                        break;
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
    }, [
        isActive,
        playPause,
        next,
        prev,
        seekTo,
        setVolume,
        toggleMute,
        toggleLyricsPanel,
        toggleVideo,
        shuffle,
        cycleRepeat,
        toggleFullscreen,
        togglePiP,
        pipSupported,
        exitFullscreenIfEntered,
        showHud,
    ]);

    const handleLyricClick = (targetSeconds: number) => {
        seekTo(targetSeconds);
    };

    const handleArtistClick = () => {
        openCurrentArtistPage(songInfo.artist);
        setIsIdle(false);
        exitFullscreenIfEntered();
        setIsActive(false);
    };

    useEffect(() => {
        if (!(isActive && showVideo)) return;

        const pageWasOpen = isPlayerPageOpen();
        let everSwitched = false;
        let resumeTimer: ReturnType<typeof setTimeout> | null = null;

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
            if (getAvSelection() === 'video') return;

            if (hasVideoCounterpart() && canEnableVideoMode()) {
                const resumeAt = stateRef.current.currentTimeSec;
                const method = switchPlayback('video');
                if (method) everSwitched = true;
                if (method === 'queue') resumeAfterSwitch(resumeAt);
            }
        };

        enforce();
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

    useEffect(() => {
        const root = document.documentElement;
        const clear = () => {
            document.body.classList.remove(VIDEO_MODE_CLASS);
            ['top', 'left', 'width', 'height'].forEach((key) =>
                root.style.removeProperty(`--focus-video-${key}`)
            );
        };

        if (!(isActive && showVideo && videoActive)) {
            clear();
            return;
        }

        document.body.classList.add(VIDEO_MODE_CLASS);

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

        // Mantém o <video> alinhado durante a animação de entrada e abertura/fechamento das letras
        let slideSyncRaf = 0;
        const syncStart = performance.now();
        const runSlideSync = () => {
            syncPosition();
            if (performance.now() - syncStart < 620) {
                slideSyncRaf = requestAnimationFrame(runSlideSync);
            }
        };
        slideSyncRaf = requestAnimationFrame(runSlideSync);

        const slot = document.querySelector('#focus-overlay .focus-album-container');
        const resizeObserver = slot ? new ResizeObserver(syncPosition) : null;
        if (slot && resizeObserver) resizeObserver.observe(slot);

        const lyricsEl = document.querySelector('#focus-overlay .focus-lyrics');
        lyricsEl?.addEventListener('transitionend', syncPosition);
        window.addEventListener('resize', syncPosition);

        return () => {
            cancelAnimationFrame(raf1);
            cancelAnimationFrame(slideSyncRaf);
            resizeObserver?.disconnect();
            lyricsEl?.removeEventListener('transitionend', syncPosition);
            window.removeEventListener('resize', syncPosition);
            if (pageEl && pageWasStatic) {
                pageEl.style.position = '';
            }
            clear();
        };
    }, [isActive, showVideo, videoActive, showLyrics, karaokeMode]);

    const emptyPlaylists = isActive && !songInfo.title ? getSidebarPlaylists().slice(0, 6) : [];

    return (
        <>
            <BrowserNavButtons />
            <FocusButton
                onClick={toggle}
                pipSupported={pipSupported}
                isPiPOpen={isPiPOpen}
                onTogglePiP={togglePiP}
            />
            {isRendered && (
                <ErrorBoundary onClose={toggle}>
                    <div
                        ref={overlayRef}
                        id="focus-overlay"
                        className={`${isActive ? (isEntering ? 'visible focus-entering' : 'visible') : 'closing'} backdrop-${preferences.focusBackdropStyle} ${isPlaying ? 'is-playing' : ''} ${isIdle ? 'is-idle' : ''} ${showLyrics ? 'has-lyrics' : ''} ${karaokeMode && showLyrics ? 'lyrics-focus-mode' : ''}`}
                        aria-hidden={!isActive}
                    >
                        <FocusClock visible={preferences.showClock} />

                        <div className="focus-top-actions">
                            <button
                                type="button"
                                className="focus-top-btn"
                                title={t('commandPaletteOpen')}
                                aria-label={t('commandPaletteAria')}
                                onClick={() => setPaletteOpen(true)}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                                </svg>
                            </button>

                            {pipSupported && (
                                <button
                                    type="button"
                                    className="focus-top-btn"
                                    title={isPiPOpen ? t('pipClose') : t('pipOpen')}
                                    aria-label={isPiPOpen ? t('pipCloseAria') : t('pipOpenAria')}
                                    aria-pressed={isPiPOpen}
                                    onClick={togglePiP}
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M19 7h-8v6h8V7zm2-4H3c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16.01H3V4.98h18v14.03z" />
                                    </svg>
                                </button>
                            )}

                            <QuickSettingsPopover
                                backdropStyle={preferences.focusBackdropStyle}
                                onChangeBackdrop={(style) => updatePreferences({ focusBackdropStyle: style })}
                                showClock={preferences.showClock}
                                onToggleClock={(value) => updatePreferences({ showClock: value })}
                                onOpenShortcuts={() => setShortcutsOpen(true)}
                            />

                            <button
                                type="button"
                                className="focus-top-btn"
                                title={isFullscreen ? t('exitFullscreen') : t('enterFullscreen')}
                                aria-label={isFullscreen ? t('exitFullscreenAria') : t('enterFullscreenAria')}
                                aria-pressed={isFullscreen}
                                onClick={toggleFullscreen}
                            >
                                {isFullscreen ? (
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M5 16h3v3h2v-5H5v2zm3-8H5v2h5V5H8v3zm6 11h2v-3h3v-2h-5v5zm2-11V5h-2v5h5V8h-3z" />
                                    </svg>
                                ) : (
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                                    </svg>
                                )}
                            </button>

                            <button
                                type="button"
                                className="focus-close-btn"
                                title={t('closeFocusTitle')}
                                aria-label={t('closeFocusAria')}
                                onClick={toggle}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
                                </svg>
                            </button>
                        </div>

                        {!songInfo.title ? (
                            <div className="focus-empty-state">
                                <h2>{t('emptyFocusTitle')}</h2>
                                <p>{t('emptyFocusSubtitle')}</p>
                                {emptyPlaylists.length > 0 && (
                                    <div className="focus-empty-playlists">
                                        {emptyPlaylists.map((playlist) => (
                                            <button
                                                key={playlist.href || playlist.title}
                                                type="button"
                                                className="focus-empty-playlist-btn"
                                                onClick={() => {
                                                    setIsActive(false);
                                                    openSidebarPlaylist(playlist);
                                                }}
                                            >
                                                {playlist.title}
                                            </button>
                                        ))}
                                    </div>
                                )}
                                <button
                                    type="button"
                                    className="focus-empty-home-btn"
                                    onClick={() => {
                                        setIsActive(false);
                                        const homeLink = document.querySelector<HTMLElement>(
                                            'ytmusic-guide-entry-renderer a[href="/"], #mini-guide-renderer a[href="/"]'
                                        );
                                        if (homeLink) {
                                            homeLink.click();
                                        } else {
                                            window.location.href = 'https://music.youtube.com/';
                                        }
                                    }}
                                >
                                    {t('emptyFocusOpenHome')}
                                </button>
                            </div>
                        ) : (
                            <>
                                <Lyrics
                                    title={songInfo.title}
                                    artist={songInfo.artist}
                                    isVisible={showLyrics}
                                    currentTime={songInfo.currentTimeSec}
                                    duration={songInfo.duration}
                                    onLineClick={handleLyricClick}
                                    karaokeMode={karaokeMode}
                                    onToggleKaraoke={() => setKaraokeMode((prevMode) => !prevMode)}
                                    onActiveLineChange={setActiveLyricLine}
                                />

                                <FocusPlayer
                                    visualizerRef={visualizerRef}
                                    songInfo={songInfo}
                                    isPlaying={isPlaying}
                                    volume={volume}
                                    isMuted={isMuted}
                                    isLiked={isLiked}
                                    repeatMode={repeatMode}
                                    isShuffled={isShuffled}
                                    onVolumeChange={setVolume}
                                    onToggleMute={toggleMute}
                                    onLike={toggleLike}
                                    onCycleRepeat={cycleRepeat}
                                    onShuffle={shuffle}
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

                                <UpNext {...upNextInfo} onPlayNext={next} />
                            </>
                        )}

                        {hud && (
                            <div className="focus-hud" role="status" aria-live="polite">
                                {hud.kind === 'volume' ? (
                                    <>
                                        {hud.value === 0 ? (
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
                                            </svg>
                                        ) : (
                                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                                <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                                            </svg>
                                        )}
                                        <div className="focus-hud-bar" aria-hidden="true">
                                            <div className="focus-hud-bar-fill" style={{ width: `${hud.value}%` }} />
                                        </div>
                                        <span>{hud.text}</span>
                                    </>
                                ) : hud.kind === 'seek' ? (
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
                                ) : (
                                    <span>{hud.text}</span>
                                )}
                            </div>
                        )}

                        <p className="focus-shortcuts-hint" aria-hidden="true">
                            {t('shortcutsHint')}
                        </p>

                        <PixDonation />

                        {shortcutsOpen && (
                            <ShortcutsModal onClose={() => setShortcutsOpen(false)} />
                        )}
                    </div>
                </ErrorBoundary>
            )}

            {paletteOpen && (
                <CommandPalette
                    pipSupported={pipSupported}
                    onClose={() => setPaletteOpen(false)}
                    onToggleFocusMode={toggle}
                    onTogglePiP={togglePiP}
                    onExitFocusForNavigation={() => {
                        setIsIdle(false);
                        exitFullscreenIfEntered();
                        setIsActive(false);
                    }}
                />
            )}

            <MiniPlayerPiP
                container={pipContainer}
                songInfo={songInfo}
                isPlaying={isPlaying}
                isLiked={isLiked}
                isMuted={isMuted}
                activeLyricLine={showLyrics ? activeLyricLine : null}
                onPlayPause={playPause}
                onNext={next}
                onPrev={prev}
                onLike={toggleLike}
                onToggleMute={toggleMute}
                onSeek={seekTo}
                onReturnToFocus={() => {
                    window.focus();
                    closePiP();
                    setIsActive(true);
                }}
            />
        </>
    );
};

export default FocusMode;
