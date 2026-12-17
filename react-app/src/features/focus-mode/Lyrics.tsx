import React, { useEffect, useState, useRef, useMemo } from 'react';
import type { LyricsProps, LyricLine, LyricsResult, LyricsSearchCandidate } from '../../types';
import {
    fetchLyrics,
    formatOffset,
    formatTime,
    isLyricsInCache,
    loadLyricsOffset,
    LYRICS_TOTAL_TIMEOUT_MS,
    LyricsUnavailableError,
    saveLyricsOffset,
    searchLyricsCandidates,
    setCachedLyrics,
    clampOffset,
    computeCenteredScrollTop,
} from '../../services';
import { useI18n } from '../../hooks/useI18n';
import { usePreferences } from '../../hooks/usePreferences';
import type { LyricsFontSize } from '../../services/PreferencesService';
import LyricsSkeleton from './LyricsSkeleton';

const FONT_SIZE_ORDER: LyricsFontSize[] = ['sm', 'md', 'lg'];
const LYRICS_UI_WATCHDOG_MS = LYRICS_TOTAL_TIMEOUT_MS + 3_000;
const MAX_VISIBILITY_AUTO_RETRIES = 2;

interface LyricsViewState {
    trackKey: string;
    status: 'idle' | 'loading' | 'loaded' | 'error';
    syncedLyrics: LyricLine[];
    plainLyrics: string | null;
    error: string | null;
    transientError: boolean;
}

const EMPTY_VIEW: LyricsViewState = {
    trackKey: '',
    status: 'idle',
    syncedLyrics: [],
    plainLyrics: null,
    error: null,
    transientError: false,
};

/**
 * Lyrics 2.0 - Letras sincronizadas com offset por faixa, busca manual,
 * ajuste de fonte e modo karaokê/foco na letra.
 */
const Lyrics: React.FC<LyricsProps> = ({
    title,
    artist,
    isVisible,
    currentTime = 0,
    duration,
    onLineClick,
    karaokeMode = false,
    onToggleKaraoke,
    onActiveLineChange,
}) => {
    const { t } = useI18n();
    const { preferences, update: updatePreferences } = usePreferences();

    const [viewState, setViewState] = useState<LyricsViewState>(EMPTY_VIEW);
    const [offset, setOffset] = useState(0);
    const [retryNonce, setRetryNonce] = useState(0);

    const trackKey = title && artist ? `${title}|${artist}` : '';

    const activeView = viewState.trackKey === trackKey ? viewState : EMPTY_VIEW;
    const syncedLyrics = activeView.syncedLyrics;
    const plainLyrics = activeView.plainLyrics;
    const loading = activeView.status === 'loading';
    const error = activeView.error;

    // Busca manual
    const [searchOpen, setSearchOpen] = useState(false);
    const [searchTitle, setSearchTitle] = useState(title);
    const [searchArtist, setSearchArtist] = useState(artist);
    const [searching, setSearching] = useState(false);
    const [searchError, setSearchError] = useState<string | null>(null);
    const [candidates, setCandidates] = useState<LyricsSearchCandidate[] | null>(null);

    const [trackedKey, setTrackedKey] = useState(trackKey);
    if (trackedKey !== trackKey) {
        setTrackedKey(trackKey);
        setSearchOpen(false);
        setSearchTitle(title);
        setSearchArtist(artist);
        setSearching(false);
        setSearchError(null);
        setCandidates(null);
        setRetryNonce(0);
    }

    const activeLineRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const completedTrackRef = useRef<string | null>(null);
    const lastTrackKeyRef = useRef<string>('');
    const autoFetchAbortRef = useRef<AbortController | null>(null);
    const searchAbortRef = useRef<AbortController | null>(null);
    const durationRef = useRef(duration);
    const durationWaiterRef = useRef<(() => void) | null>(null);
    const tRef = useRef(t);
    const fetchStartedAtRef = useRef<number>(0);
    const viewStateRef = useRef<LyricsViewState>(EMPTY_VIEW);
    const visibilityRetriesRef = useRef<{ trackKey: string; count: number }>({ trackKey: '', count: 0 });

    useEffect(() => {
        durationRef.current = duration;
        if (typeof duration === 'number' && duration > 0 && durationWaiterRef.current) {
            const wake = durationWaiterRef.current;
            durationWaiterRef.current = null;
            wake();
        }
    }, [duration]);

    useEffect(() => {
        tRef.current = t;
    }, [t]);

    useEffect(() => {
        viewStateRef.current = viewState;
    }, [viewState]);

    useEffect(() => {
        searchAbortRef.current?.abort();
        searchAbortRef.current = null;
    }, [trackKey]);

    // Carrega o offset salvo por faixa
    useEffect(() => {
        if (!title || !artist) return;
        let cancelled = false;
        void loadLyricsOffset(title, artist).then((saved) => {
            if (!cancelled) setOffset(saved);
        });
        return () => {
            cancelled = true;
        };
    }, [title, artist]);

    // Busca letra automática quando a música ou visibilidade muda
    useEffect(() => {
        if (lastTrackKeyRef.current !== trackKey) {
            lastTrackKeyRef.current = trackKey;
            completedTrackRef.current = null;
            visibilityRetriesRef.current = { trackKey, count: 0 };
        }

        if (!isVisible || !trackKey) return;
        if (completedTrackRef.current === trackKey) return;

        const abortController = new AbortController();
        autoFetchAbortRef.current = abortController;

        const applyResult = (result: LyricsResult) => {
            if (result.syncedLyrics.length > 0) {
                setViewState({
                    trackKey,
                    status: 'loaded',
                    syncedLyrics: result.syncedLyrics,
                    plainLyrics: null,
                    error: null,
                    transientError: false,
                });
            } else if (result.plainLyrics) {
                setViewState({
                    trackKey,
                    status: 'loaded',
                    syncedLyrics: [],
                    plainLyrics: result.plainLyrics,
                    error: null,
                    transientError: false,
                });
            } else {
                setViewState({
                    trackKey,
                    status: 'error',
                    syncedLyrics: [],
                    plainLyrics: null,
                    error: tRef.current('lyricsNotFound'),
                    transientError: false,
                });
            }
        };

        const waitForDuration = (maxMs: number): Promise<void> => {
            if (typeof durationRef.current === 'number' && durationRef.current > 0) {
                return Promise.resolve();
            }
            return new Promise<void>((resolve) => {
                let done = false;
                let timer: ReturnType<typeof setTimeout> | null = null;
                const finish = () => {
                    if (done) return;
                    done = true;
                    if (timer !== null) clearTimeout(timer);
                    if (durationWaiterRef.current === finish) {
                        durationWaiterRef.current = null;
                    }
                    abortController.signal.removeEventListener('abort', finish);
                    resolve();
                };
                durationWaiterRef.current = finish;
                abortController.signal.addEventListener('abort', finish, { once: true });
                timer = setTimeout(finish, maxMs);
            });
        };

        const watchdogTimer = setTimeout(() => {
            if (abortController.signal.aborted) return;
            abortController.abort();
            completedTrackRef.current = null;
            setViewState({
                trackKey,
                status: 'error',
                syncedLyrics: [],
                plainLyrics: null,
                error: tRef.current('lyricsFailed'),
                transientError: true,
            });
        }, LYRICS_UI_WATCHDOG_MS);

        const runFetch = async () => {
            fetchStartedAtRef.current = Date.now();
            const cached = isLyricsInCache(title, artist);
            if (!cached) {
                setViewState({
                    trackKey,
                    status: 'loading',
                    syncedLyrics: [],
                    plainLyrics: null,
                    error: null,
                    transientError: false,
                });
                if (!(typeof durationRef.current === 'number' && durationRef.current > 0)) {
                    await waitForDuration(350);
                    if (abortController.signal.aborted) return;
                }
            }

            try {
                const result = await fetchLyrics(title, artist, durationRef.current, abortController.signal);
                if (!abortController.signal.aborted) {
                    completedTrackRef.current = trackKey;
                    applyResult(result);
                }
            } catch (err) {
                if ((err instanceof Error && err.name === 'AbortError') || abortController.signal.aborted) {
                    return;
                }
                if (err instanceof LyricsUnavailableError) {
                    completedTrackRef.current = null;
                    setViewState({
                        trackKey,
                        status: 'error',
                        syncedLyrics: [],
                        plainLyrics: null,
                        error: tRef.current('lyricsFailed'),
                        transientError: true,
                    });
                } else {
                    completedTrackRef.current = trackKey;
                    setViewState({
                        trackKey,
                        status: 'error',
                        syncedLyrics: [],
                        plainLyrics: null,
                        error: tRef.current('lyricsNotFound'),
                        transientError: false,
                    });
                }
            } finally {
                clearTimeout(watchdogTimer);
                if (autoFetchAbortRef.current === abortController) {
                    autoFetchAbortRef.current = null;
                }
            }
        };

        void runFetch();

        return () => {
            clearTimeout(watchdogTimer);
            durationWaiterRef.current = null;
            abortController.abort();
            if (autoFetchAbortRef.current === abortController) {
                autoFetchAbortRef.current = null;
            }
        };
    }, [title, artist, trackKey, isVisible, retryNonce]);

    // Recuperação quando o usuário volta para a aba após ouvir faixas em segundo plano
    useEffect(() => {
        if (!isVisible || !trackKey) return;

        const handleVisibilityChange = () => {
            if (document.visibilityState !== 'visible') return;

            if (durationWaiterRef.current && Date.now() - fetchStartedAtRef.current >= 350) {
                const wake = durationWaiterRef.current;
                durationWaiterRef.current = null;
                wake();
            }

            const current = viewStateRef.current;
            if (
                current.trackKey === trackKey &&
                current.status === 'loading' &&
                Date.now() - fetchStartedAtRef.current > LYRICS_TOTAL_TIMEOUT_MS
            ) {
                autoFetchAbortRef.current?.abort();
                autoFetchAbortRef.current = null;
                completedTrackRef.current = null;
                setRetryNonce((n) => n + 1);
                return;
            }

            if (
                current.trackKey === trackKey &&
                current.status === 'error' &&
                current.transientError &&
                visibilityRetriesRef.current.count < MAX_VISIBILITY_AUTO_RETRIES
            ) {
                visibilityRetriesRef.current.count += 1;
                completedTrackRef.current = null;
                setRetryNonce((n) => n + 1);
                return;
            }

            if (
                (current.trackKey !== trackKey || current.status === 'idle') &&
                completedTrackRef.current !== trackKey &&
                !autoFetchAbortRef.current
            ) {
                setRetryNonce((n) => n + 1);
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => {
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, [isVisible, trackKey]);

    useEffect(() => {
        return () => searchAbortRef.current?.abort();
    }, []);

    const [autoScroll, setAutoScroll] = useState(true);
    const isProgrammaticScroll = useRef(false);

    const activeIndex = useMemo(() => {
        const adjustedTime = currentTime + offset;
        for (let i = syncedLyrics.length - 1; i >= 0; i--) {
            if (adjustedTime >= syncedLyrics[i].time) {
                return i;
            }
        }
        return -1;
    }, [syncedLyrics, currentTime, offset]);

    const activeLineText = activeIndex >= 0 ? syncedLyrics[activeIndex].text : null;
    useEffect(() => {
        onActiveLineChange?.(activeLineText);
    }, [activeLineText, onActiveLineChange]);

    useEffect(() => {
        if (autoScroll && activeIndex >= 0 && activeLineRef.current && containerRef.current) {
            const container = containerRef.current;
            const line = activeLineRef.current;
            isProgrammaticScroll.current = true;
            const containerRect = container.getBoundingClientRect();
            const lineRect = line.getBoundingClientRect();
            const targetTop = computeCenteredScrollTop({
                containerScrollTop: container.scrollTop,
                containerTop: containerRect.top,
                containerClientHeight: container.clientHeight,
                containerScrollHeight: container.scrollHeight,
                lineTop: lineRect.top,
                lineHeight: lineRect.height,
            });
            if (typeof container.scrollTo === 'function') {
                container.scrollTo({ top: targetTop, behavior: 'smooth' });
            } else {
                container.scrollTop = targetTop;
            }
            const timeout = setTimeout(() => {
                isProgrammaticScroll.current = false;
            }, 500);
            return () => clearTimeout(timeout);
        }
    }, [activeIndex, autoScroll]);

    const handleScroll = () => {
        if (isProgrammaticScroll.current) return;
        if (!activeLineRef.current || !containerRef.current) return;

        const container = containerRef.current;
        const activeLine = activeLineRef.current;

        const containerRect = container.getBoundingClientRect();
        const lineRect = activeLine.getBoundingClientRect();
        const containerCenter = containerRect.top + containerRect.height / 2;
        const activeLineCenter = lineRect.top + lineRect.height / 2;
        const distance = Math.abs(containerCenter - activeLineCenter);

        const RE_ENABLE_THRESHOLD = 100;
        const DISABLE_THRESHOLD = 110;

        if (distance < RE_ENABLE_THRESHOLD && !autoScroll) {
            setAutoScroll(true);
        } else if (distance > DISABLE_THRESHOLD && autoScroll) {
            setAutoScroll(false);
        }
    };

    const adjustOffset = (delta: number) => {
        const next = clampOffset(offset + delta);
        setOffset(next);
        void saveLyricsOffset(title, artist, next);
    };

    const resetOffset = () => {
        setOffset(0);
        void saveLyricsOffset(title, artist, 0);
    };

    const cycleFontSize = () => {
        const idx = FONT_SIZE_ORDER.indexOf(preferences.lyricsFontSize);
        const nextSize = FONT_SIZE_ORDER[(idx + 1) % FONT_SIZE_ORDER.length];
        updatePreferences({ lyricsFontSize: nextSize });
    };

    const toggleSearch = () => {
        setSearchOpen((prev) => {
            const next = !prev;
            if (next) {
                setSearchTitle(title);
                setSearchArtist(artist);
                setCandidates(null);
                setSearchError(null);
            } else {
                searchAbortRef.current?.abort();
                searchAbortRef.current = null;
                setSearching(false);
            }
            return next;
        });
    };

    const handleSearchSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!searchTitle.trim()) return;

        searchAbortRef.current?.abort();
        const controller = new AbortController();
        searchAbortRef.current = controller;

        setSearching(true);
        setSearchError(null);
        try {
            const found = await searchLyricsCandidates(searchTitle, searchArtist, controller.signal);
            if (!controller.signal.aborted) {
                setCandidates(found);
            }
        } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return;
            setSearchError(t('lyricsFailed'));
            setCandidates(null);
        } finally {
            if (!controller.signal.aborted) {
                setSearching(false);
            }
        }
    };

    const handleSelectCandidate = (candidate: LyricsSearchCandidate) => {
        const nextResult: LyricsResult = candidate.hasSynced
            ? { syncedLyrics: candidate.syncedLyrics, plainLyrics: null }
            : { syncedLyrics: [], plainLyrics: candidate.plainLyrics };

        autoFetchAbortRef.current?.abort();
        autoFetchAbortRef.current = null;
        durationWaiterRef.current = null;
        setCachedLyrics(title, artist, nextResult);
        completedTrackRef.current = trackKey;
        setViewState({
            trackKey,
            status: 'loaded',
            syncedLyrics: nextResult.syncedLyrics,
            plainLyrics: nextResult.plainLyrics,
            error: null,
            transientError: false,
        });
        setSearchOpen(false);
    };

    return (
        <div
            className={`focus-lyrics lyrics-size-${preferences.lyricsFontSize} ${isVisible ? 'visible' : ''} ${karaokeMode ? 'karaoke' : ''}`}
            aria-hidden={!isVisible}
        >
            <div className="focus-lyrics-shell">
                <div className="focus-lyrics-header">
                <h3>{t('lyricsHeader')}</h3>

                <div className="focus-lyrics-tools">
                    <button
                        type="button"
                        className="focus-lyrics-tool-btn"
                        onClick={cycleFontSize}
                        title={t('lyricsFontSizeAria')}
                        aria-label={t('lyricsFontSizeAria')}
                    >
                        A{preferences.lyricsFontSize === 'sm' ? '−' : preferences.lyricsFontSize === 'lg' ? '+' : ''}
                    </button>

                    <button
                        type="button"
                        className={`focus-lyrics-tool-btn ${searchOpen ? 'active' : ''}`}
                        onClick={toggleSearch}
                        title={t('lyricsSearch')}
                        aria-label={t('lyricsSearchAria')}
                        aria-pressed={searchOpen}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                        </svg>
                    </button>

                    {onToggleKaraoke && (
                        <button
                            type="button"
                            className={`focus-lyrics-tool-btn ${karaokeMode ? 'active' : ''}`}
                            onClick={onToggleKaraoke}
                            title={karaokeMode ? t('lyricsKaraokeExit') : t('lyricsKaraokeEnter')}
                            aria-label={karaokeMode ? t('lyricsKaraokeExit') : t('lyricsKaraokeEnter')}
                            aria-pressed={karaokeMode}
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" />
                            </svg>
                        </button>
                    )}

                    {syncedLyrics.length > 0 && (
                        <button
                            type="button"
                            className={`focus-pill-btn ${autoScroll ? 'active' : ''}`}
                            onClick={() => setAutoScroll(!autoScroll)}
                            title={autoScroll ? t('disableAutoScroll') : t('enableAutoScroll')}
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" transform={autoScroll ? "rotate(180 12 12)" : ""} />
                            </svg>
                            <span>{autoScroll ? t('syncOn') : t('syncOff')}</span>
                        </button>
                    )}
                </div>
            </div>

            {syncedLyrics.length > 0 && (
                <div className="focus-lyrics-offset-bar">
                    <button
                        type="button"
                        className="focus-offset-btn"
                        onClick={() => adjustOffset(-0.5)}
                        title={t('lyricsOffsetMinus')}
                        aria-label={t('lyricsOffsetMinus')}
                    >
                        −0.5s
                    </button>
                    <button
                        type="button"
                        className={`focus-offset-value ${offset !== 0 ? 'modified' : ''}`}
                        onClick={resetOffset}
                        title={t('lyricsOffsetReset')}
                        aria-label={t('lyricsOffsetReset')}
                    >
                        {formatOffset(offset)}
                    </button>
                    <button
                        type="button"
                        className="focus-offset-btn"
                        onClick={() => adjustOffset(0.5)}
                        title={t('lyricsOffsetPlus')}
                        aria-label={t('lyricsOffsetPlus')}
                    >
                        +0.5s
                    </button>
                </div>
            )}

            {searchOpen && (
                <div className="lyrics-search-panel">
                    <form className="lyrics-search-form" onSubmit={(e) => void handleSearchSubmit(e)}>
                        <input
                            type="text"
                            className="lyrics-search-input"
                            value={searchTitle}
                            onChange={(e) => setSearchTitle(e.target.value)}
                            placeholder={t('lyricsSearchTitlePlaceholder')}
                        />
                        <input
                            type="text"
                            className="lyrics-search-input"
                            value={searchArtist}
                            onChange={(e) => setSearchArtist(e.target.value)}
                            placeholder={t('lyricsSearchArtistPlaceholder')}
                        />
                        <button type="submit" className="lyrics-search-submit" disabled={searching}>
                            {t('lyricsSearchSubmit')}
                        </button>
                    </form>

                    {searching && <LyricsSkeleton />}
                    {searchError && <p className="lyrics-search-msg">{searchError}</p>}
                    {candidates && candidates.length === 0 && !searching && (
                        <p className="lyrics-search-msg">{t('lyricsSearchEmpty')}</p>
                    )}
                    {candidates && candidates.length > 0 && (
                        <div className="lyrics-search-results" role="list">
                            {candidates.map((cand) => (
                                <button
                                    key={cand.id}
                                    type="button"
                                    role="listitem"
                                    className="lyrics-candidate-item"
                                    onClick={() => handleSelectCandidate(cand)}
                                >
                                    <span className="lyrics-candidate-main">
                                        <span className="lyrics-candidate-title">{cand.trackName}</span>
                                        <span className="lyrics-candidate-artist">
                                            {cand.artistName}
                                            {cand.duration ? ` · ${formatTime(cand.duration)}` : ''}
                                        </span>
                                    </span>
                                    <span className={`lyrics-candidate-badge ${cand.hasSynced ? 'synced' : ''}`}>
                                        {cand.hasSynced ? t('lyricsSearchSyncedBadge') : t('lyricsSearchPlainBadge')}
                                    </span>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}

            <div
                className="focus-lyrics-content"
                ref={containerRef}
                onScroll={handleScroll}
            >
                {loading && <LyricsSkeleton />}
                {error && <p className="lyrics-error">{error}</p>}

                {syncedLyrics.length > 0 && (
                    <div className="synced-lyrics">
                        {syncedLyrics.map((line, index) => {
                            const isNear = activeIndex >= 0 && Math.abs(index - activeIndex) <= 2;
                            return (
                                <div
                                    key={index}
                                    ref={index === activeIndex ? activeLineRef : null}
                                    className={`lyric-line ${index === activeIndex ? 'active' : ''} ${index < activeIndex ? 'past' : ''} ${isNear ? 'near' : ''}`}
                                    onClick={() => {
                                        setAutoScroll(true);
                                        onLineClick?.(Math.max(0, line.time - offset));
                                    }}
                                    title={t('jumpToLyric')}
                                >
                                    {line.text}
                                </div>
                            );
                        })}
                    </div>
                )}

                {plainLyrics && !syncedLyrics.length && (
                    <pre className="lyrics-text">{plainLyrics}</pre>
                )}
            </div>
            </div>
        </div>
    );
};

export default Lyrics;
