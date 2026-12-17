/**
 * useSongState - Hook for current song information
 *
 * Single Responsibility: Track and provide current song metadata
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import type { SongInfo } from '../types';
import { DEFAULT_SONG_INFO } from '../types';
import { SELECTORS } from '../constants';
import {
    extractPalette,
    applyThemePalette,
    setAlbumArtVariable,
    timeStateService,
    onPlayerState,
} from '../services';
import { watchDom } from '../services/DomWatcher';
import { checkPlayerSelectors } from '../services/YTMHealth';

const getPlayerVideo = (): HTMLVideoElement | null =>
    document.querySelector<HTMLVideoElement>(SELECTORS.PLAYER_VIDEO) ||
    document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);

/**
 * Hook to track and provide current song information
 *
 * Observes YouTube Music DOM for song changes and syncs metadata
 */
export const useSongState = () => {
    const [songInfo, setSongInfo] = useState<SongInfo>(DEFAULT_SONG_INFO);
    const lastAlbumArtRef = useRef('');
    const lastSongIdRef = useRef('');
    const checkedSongRef = useRef('');
    const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    /**
     * Sync song metadata from DOM (async part for album art)
     */
    const handleAlbumArtChange = useCallback(async (newSrc: string) => {
        if (newSrc && newSrc !== lastAlbumArtRef.current) {
            lastAlbumArtRef.current = newSrc;
            setAlbumArtVariable(newSrc);
            const palette = await extractPalette(newSrc);
            // Descarta resultado obsoleto se outra capa assumiu enquanto a extração rodava
            if (lastAlbumArtRef.current !== newSrc) return;
            applyThemePalette(palette);
        }
    }, []);

    /**
     * Sync song metadata from DOM (sync version for event listeners)
     */
    const syncSongInfo = useCallback(() => {
        const titleEl = document.querySelector(SELECTORS.TITLE);
        const artistEl = document.querySelector(SELECTORS.ARTIST);

        const newTitle = titleEl?.textContent?.trim() || '';
        const newArtist = artistEl?.textContent?.split('•')[0].trim() || '';
        const songId = newTitle ? `${newTitle}-${newArtist}` : '';

        // Detect song change
        const songChanged = songId !== '' && songId !== lastSongIdRef.current && lastSongIdRef.current !== '';

        if (songChanged) {
            lastSongIdRef.current = songId;
            timeStateService.setTransitioning(true);

            // Reset to default with new song info
            setSongInfo({
                ...DEFAULT_SONG_INFO,
                title: newTitle,
                artist: newArtist,
            });

            // Short delay then resume time updates
            if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
            transitionTimerRef.current = setTimeout(() => {
                transitionTimerRef.current = null;
                timeStateService.setTransitioning(false);
            }, 100);
        }

        if (lastSongIdRef.current === '' && songId !== '') {
            lastSongIdRef.current = songId;
        }

        // Com uma música carregada, confere (uma vez por faixa) se o DOM de que dependemos ainda existe
        if (newTitle && checkedSongRef.current !== songId) {
            checkedSongRef.current = songId;
            checkPlayerSelectors();
        }

        // Handle album art
        const artEl = document.querySelector<HTMLImageElement>(SELECTORS.ALBUM_ART);
        let newSrc = '';

        if (artEl) {
            newSrc = artEl.src;

            // Request higher resolution
            if (newSrc.includes('googleusercontent.com')) {
                newSrc = newSrc.replace(/w\d+-h\d+/, 'w1200-h1200');
            }

            // Handle album art asynchronously (fire and forget)
            void handleAlbumArtChange(newSrc);
        }

        // Get time state from centralized service
        const timeState = timeStateService.getState();

        setSongInfo((info) => ({
            ...info,
            albumArt: newSrc,
            title: newTitle,
            artist: newArtist,
            currentTime: songChanged ? '0:00' : timeState.currentTime,
            currentTimeSec: songChanged ? 0 : timeState.currentTimeSec,
            totalTime: timeState.totalTime,
            progress: songChanged ? 0 : timeState.progress,
            duration: timeState.duration,
        }));
    }, [handleAlbumArtChange]);

    // Subscribe to time state updates
    useEffect(() => {
        const unsubscribe = timeStateService.subscribe((timeState) => {
            setSongInfo((info) => ({
                ...info,
                currentTime: timeState.currentTime,
                currentTimeSec: timeState.currentTimeSec,
                totalTime: timeState.totalTime,
                progress: timeState.progress,
                duration: timeState.duration,
            }));
        });

        // Posição fracionada direto do player (sincronia fina das letras)
        const unsubscribePlayer = onPlayerState((snapshot) => {
            timeStateService.setPreciseTime(snapshot.currentTime);
        });

        return () => {
            unsubscribe();
            unsubscribePlayer();
        };
    }, []);

    // Set up MutationObserver for song changes
    useEffect(() => {
        let mutationTimeout: ReturnType<typeof setTimeout> | null = null;
        const debouncedSync = () => {
            if (mutationTimeout) return;
            mutationTimeout = setTimeout(() => {
                mutationTimeout = null;
                syncSongInfo();
                timeStateService.sync();
            }, 250);
        };

        // A player bar é recriada pela SPA durante a sessão: o observer
        // precisa ser re-adquirido, senão as atualizações param
        let observer: MutationObserver | null = null;
        let observedBar: Element | null = null;
        const ensureObserver = () => {
            const playerBar = document.querySelector(SELECTORS.PLAYER_BAR);
            if (!playerBar || playerBar === observedBar) return;

            observer?.disconnect();
            observer = new MutationObserver(debouncedSync);
            observer.observe(playerBar, {
                subtree: true,
                attributes: true,
                attributeFilter: ['aria-valuenow', 'aria-pressed', 'src'],
                childList: true,
            });
            observedBar = playerBar;
        };

        // Video event handlers
        const handleEnded = () => {
            timeStateService.setTransitioning(true);
        };

        let lastTimeUpdate = 0;
        const throttledTimeUpdate = () => {
            const now = Date.now();
            if (now - lastTimeUpdate >= 250) {
                lastTimeUpdate = now;
                timeStateService.sync();
            }
        };

        let boundVideo: HTMLVideoElement | null = null;
        const unbindVideo = () => {
            if (!boundVideo) return;
            boundVideo.removeEventListener('play', syncSongInfo);
            boundVideo.removeEventListener('pause', syncSongInfo);
            boundVideo.removeEventListener('timeupdate', throttledTimeUpdate);
            boundVideo.removeEventListener('loadeddata', syncSongInfo);
            boundVideo.removeEventListener('ended', handleEnded);
            delete boundVideo.dataset.focusModeBound;
            boundVideo = null;
        };

        const bindVideo = () => {
            const video = getPlayerVideo();
            if (!video) return;
            if (boundVideo && boundVideo !== video) {
                unbindVideo();
            }
            if (!video.dataset.focusModeBound) {
                video.dataset.focusModeBound = 'true';
                boundVideo = video;
                video.addEventListener('play', syncSongInfo);
                video.addEventListener('pause', syncSongInfo);
                video.addEventListener('timeupdate', throttledTimeUpdate);
                video.addEventListener('loadeddata', syncSongInfo);
                video.addEventListener('ended', handleEnded);
            }
        };

        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                syncSongInfo();
                timeStateService.sync();
            }
        };

        const stopWatching = watchDom(() => {
            ensureObserver();
            bindVideo();
        });

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Initial sync (deferred to avoid synchronous setState in effect)
        queueMicrotask(() => {
            syncSongInfo();
            timeStateService.sync();
        });

        return () => {
            observer?.disconnect();
            if (mutationTimeout) clearTimeout(mutationTimeout);
            if (transitionTimerRef.current) {
                clearTimeout(transitionTimerRef.current);
                transitionTimerRef.current = null;
            }
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            stopWatching();
            unbindVideo();
        };
    }, [syncSongInfo]);

    return songInfo;
};
