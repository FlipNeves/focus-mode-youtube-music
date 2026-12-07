import React, { useEffect, useState, useRef, useMemo } from 'react';
import type { LyricsProps, LyricLine, LyricsResult } from '../../types';
import { fetchLyrics, isLyricsInCache, LyricsUnavailableError } from '../../services';
import { useI18n } from '../../hooks/useI18n';
import LyricsSkeleton from './LyricsSkeleton';

/**
 * Lyrics component - Displays synchronized or plain lyrics
 * 
 * Refactored to use LyricsService for data fetching and caching.
 * Component now focuses on presentation logic only.
 */
const Lyrics: React.FC<LyricsProps> = ({ title, artist, isVisible, currentTime = 0, duration, onLineClick }) => {
    const { t } = useI18n();
    const [syncedLyrics, setSyncedLyrics] = useState<LyricLine[]>([]);
    const [plainLyrics, setPlainLyrics] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const activeLineRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const fetchedTrackRef = useRef<string | null>(null);
    const lastTrackKeyRef = useRef<string>('');

    // Fetch lyrics when song or visibility changes
    useEffect(() => {
        const trackKey = `${title}|${artist}`;
        if (lastTrackKeyRef.current !== trackKey) {
            lastTrackKeyRef.current = trackKey;
            fetchedTrackRef.current = null;
        }

        if (!isVisible || !title || !artist) return;
        if (fetchedTrackRef.current === trackKey) return;

        const abortController = new AbortController();

        const applyResult = (result: LyricsResult) => {
            if (result.syncedLyrics.length > 0) {
                setSyncedLyrics(result.syncedLyrics);
                setPlainLyrics(null);
                setError(null);
            } else if (result.plainLyrics) {
                setSyncedLyrics([]);
                setPlainLyrics(result.plainLyrics);
                setError(null);
            } else {
                setSyncedLyrics([]);
                setPlainLyrics(null);
                setError(t('lyricsNotFound'));
            }
        };

        const runFetch = async () => {
            fetchedTrackRef.current = trackKey;
            const cached = isLyricsInCache(title, artist);
            if (!cached) {
                setLoading(true);
                setError(null);
                setSyncedLyrics([]);
                setPlainLyrics(null);
            }

            try {
                const result = await fetchLyrics(title, artist, duration, abortController.signal);
                if (!abortController.signal.aborted) {
                    applyResult(result);
                }
            } catch (err) {
                if (err instanceof Error && err.name === 'AbortError') {
                    if (fetchedTrackRef.current === trackKey) {
                        fetchedTrackRef.current = null;
                    }
                    return;
                }
                if (err instanceof LyricsUnavailableError) {
                    // Falha de rede não vai para o cache: limpa marcação para tentar de novo ao reabrir
                    fetchedTrackRef.current = null;
                    setError(t('lyricsFailed'));
                } else {
                    setError(t('lyricsNotFound'));
                }
            } finally {
                if (!abortController.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        // Aguarda brevemente pela duração real antes da 1ª busca para evitar 2 requisições na troca de faixa
        let delayTimer: ReturnType<typeof setTimeout> | null = null;
        if (!isLyricsInCache(title, artist) && (!duration || duration <= 0)) {
            setLoading(true);
            setError(null);
            setSyncedLyrics([]);
            setPlainLyrics(null);
            delayTimer = setTimeout(() => {
                delayTimer = null;
                void runFetch();
            }, 350);
        } else {
            void runFetch();
        }

        return () => {
            if (delayTimer) clearTimeout(delayTimer);
            abortController.abort();
        };
    }, [title, artist, isVisible, duration, t]);

    const [autoScroll, setAutoScroll] = useState(true);
    const isProgrammaticScroll = useRef(false);

    /**
     * Find the active lyric line based on current time
     */
    const activeIndex = useMemo(() => {
        for (let i = syncedLyrics.length - 1; i >= 0; i--) {
            if (currentTime >= syncedLyrics[i].time) {
                return i;
            }
        }
        return -1;
    }, [syncedLyrics, currentTime]);

    // Auto-scroll to active lyric line (only when the active line changes)
    useEffect(() => {
        if (autoScroll && activeIndex >= 0 && activeLineRef.current && containerRef.current) {
            isProgrammaticScroll.current = true;
            activeLineRef.current.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
            });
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

        const containerCenter = container.scrollTop + container.clientHeight / 2;
        const activeLineCenter = activeLine.offsetTop + activeLine.clientHeight / 2;
        const distance = Math.abs(containerCenter - activeLineCenter);

        const RE_ENABLE_THRESHOLD = 100;
        const DISABLE_THRESHOLD = 110;

        if (distance < RE_ENABLE_THRESHOLD && !autoScroll) {
            setAutoScroll(true);
        } else if (distance > DISABLE_THRESHOLD && autoScroll) {
            setAutoScroll(false);
        }
    };

    return (
        <div className={`focus-lyrics ${isVisible ? 'visible' : ''}`}>
            <div className="focus-lyrics-header">
                <h3>{t('lyricsHeader')}</h3>
                {syncedLyrics.length > 0 && (
                    <button
                        className={`focus-pill-btn ${autoScroll ? 'active' : ''}`}
                        onClick={() => setAutoScroll(!autoScroll)}
                        title={autoScroll ? t('disableAutoScroll') : t('enableAutoScroll')}
                    >
                        <svg viewBox="0 0 24 24">
                            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 14h-2v-2h2v2zm0-4h-2V7h2v5z" transform={autoScroll ? "rotate(180 12 12)" : ""} />
                        </svg>
                        <span>{autoScroll ? t('syncOn') : t('syncOff')}</span>
                    </button>
                )}
            </div>

            <div
                className="focus-lyrics-content"
                ref={containerRef}
                onScroll={handleScroll}
            >
                {loading && <LyricsSkeleton />}
                {error && <p className="lyrics-error">{error}</p>}

                {syncedLyrics.length > 0 && (
                    <div className="synced-lyrics">
                        {syncedLyrics.map((line, index) => (
                            <div
                                key={index}
                                ref={index === activeIndex ? activeLineRef : null}
                                className={`lyric-line ${index === activeIndex ? 'active' : ''} ${index < activeIndex ? 'past' : ''}`}
                                onClick={() => onLineClick?.(line.time)}
                                title={t('jumpToLyric')}
                            >
                                {line.text}
                            </div>
                        ))}
                    </div>
                )}

                {plainLyrics && !syncedLyrics.length && (
                    <pre className="lyrics-text">{plainLyrics}</pre>
                )}
            </div>
        </div>
    );
};

export default Lyrics;
