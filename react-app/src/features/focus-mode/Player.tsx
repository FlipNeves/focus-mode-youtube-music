import React, { useEffect, useRef, useState } from 'react';
import { formatTime, getCurrentTrackUrl } from '../../services';
import { TIMING } from '../../constants';
import { useI18n } from '../../hooks/useI18n';

interface PlayerProps {
    albumArt: string;
    title: string;
    artist: string;
    currentTime: string;
    totalTime: string;
    progress: number;
    duration?: number;
    isLiked?: boolean;
    isPlaying?: boolean;
    onLike?: () => void;
    onSeek?: (time: number) => void;
    onPlayPause?: () => void;
    onArtistClick?: () => void;
}

const Player: React.FC<PlayerProps> = ({
    albumArt, title, artist,
    currentTime, totalTime,
    progress, duration,
    isLiked, isPlaying, onLike, onSeek, onPlayPause, onArtistClick
}) => {
    const { t } = useI18n();
    const displayTitle = title || t('defaultTitle');
    const displayArtist = artist || t('defaultArtist');

    const progressRef = useRef<HTMLDivElement>(null);
    const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [hovered, setHovered] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [hoverFraction, setHoverFraction] = useState(0);
    const [thumbX, setThumbX] = useState(0);
    const [shareToast, setShareToast] = useState<string | null>(null);
    const [artLayer, setArtLayer] = useState<{ current: string; prev: string }>({
        current: albumArt,
        prev: '',
    });

    if (albumArt !== artLayer.current) {
        setArtLayer({ current: albumArt, prev: artLayer.current });
    }

    useEffect(() => {
        if (!artLayer.prev) return;
        const timer = setTimeout(() => {
            setArtLayer((state) => ({ ...state, prev: '' }));
        }, 400);
        return () => clearTimeout(timer);
    }, [artLayer.prev]);

    useEffect(() => {
        return () => {
            if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        };
    }, []);

    const computePointerPosition = (clientX: number) => {
        if (!progressRef.current) return null;
        const rect = progressRef.current.getBoundingClientRect();
        if (rect.width <= 0) return null;
        const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
        return { x, fraction: x / rect.width };
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!onSeek || !duration || duration <= 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const pos = computePointerPosition(e.clientX);
        if (!pos) return;
        setIsDragging(true);
        setHoverFraction(pos.fraction);
        setThumbX(pos.x);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        const pos = computePointerPosition(e.clientX);
        if (!pos) return;
        setHoverFraction(pos.fraction);
        setThumbX(pos.x);
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging) return;
        try {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) {
                e.currentTarget.releasePointerCapture(e.pointerId);
            }
        } catch {
            // Ignora se a captura já foi liberada
        }
        const pos = computePointerPosition(e.clientX);
        const finalFraction = pos ? pos.fraction : hoverFraction;
        setIsDragging(false);
        if (onSeek && duration && duration > 0) {
            onSeek(finalFraction * duration);
        }
    };

    const handlePointerCancel = () => {
        setIsDragging(false);
    };

    const displayedProgress = isDragging ? hoverFraction * 100 : progress;
    const displayedCurrentTime = isDragging && duration
        ? formatTime(hoverFraction * duration)
        : currentTime;
    const showPreview = (hovered || isDragging) && !!duration && duration > 0;

    const showShareToast = (message: string) => {
        setShareToast(message);
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        toastTimeoutRef.current = setTimeout(() => {
            toastTimeoutRef.current = null;
            setShareToast(null);
        }, TIMING.TOAST_DURATION);
    };

    const handleShare = async () => {
        // Sem o id da faixa não há link certo: avisa em vez de copiar a URL da página
        const url = await getCurrentTrackUrl();
        if (!url) {
            showShareToast(t('linkUnavailable'));
            return;
        }

        try {
            await navigator.clipboard.writeText(url);
            showShareToast(t('linkCopied'));
        } catch {
            showShareToast(t('copyFailed'));
        }
    };

    return (
        <div className="focus-player-content">
            <div
                className="focus-album-container"
                onClick={onPlayPause}
                title={isPlaying ? t('pause') : t('play')}
                role="button"
                aria-label={isPlaying ? t('pauseMusic') : t('playMusic')}
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onPlayPause?.()}
            >
                {artLayer.prev && (
                    <img
                        src={artLayer.prev}
                        className="focus-album-art focus-album-art-prev"
                        crossOrigin="anonymous"
                        alt=""
                        aria-hidden="true"
                    />
                )}
                {albumArt ? (
                    <img src={albumArt} className="focus-album-art" crossOrigin="anonymous" alt={t('albumArtAlt', { title: displayTitle })} />
                ) : (
                    <div className="focus-album-placeholder" aria-hidden="true" />
                )}
                <div className="focus-album-overlay" aria-hidden="true">
                    {isPlaying ? (
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </div>
            </div>

            <div className="focus-song-info">
                <button className="focus-action-btn" onClick={handleShare} title={t('share')} aria-label={t('shareAria')}>
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                        <path d="M15 5l-1.41 1.41L15.17 8H9c-2.76 0-5 2.24-5 5v4h2v-4c0-1.65 1.35-3 3-3h6.17l-1.58 1.59L15 13l4-4-4-4z" fill="currentColor" />
                    </svg>
                </button>

                <div className="focus-info">
                    <h1 className="focus-title">{displayTitle}</h1>
                    <h2
                        className={`focus-artist ${onArtistClick ? 'clickable' : ''}`}
                        title={onArtistClick ? t('goToArtist') : undefined}
                        role={onArtistClick ? 'link' : undefined}
                        tabIndex={onArtistClick ? 0 : undefined}
                        onClick={onArtistClick}
                        onKeyDown={(e) => e.key === 'Enter' && onArtistClick?.()}
                    >
                        {displayArtist}
                    </h2>
                </div>

                {onLike && (
                    <button
                        className={`focus-action-btn ${isLiked ? 'active' : ''}`}
                        onClick={onLike}
                        title={isLiked ? t('unlike') : t('like')}
                        aria-label={isLiked ? t('unlikeAria') : t('likeAria')}
                        aria-pressed={isLiked}
                    >
                        {isLiked ? (
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
                            </svg>
                        ) : (
                            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                                <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2zM9 19V9l4.34-4.34L12 9h9v2l-3 7H9z" />
                            </svg>
                        )}
                    </button>
                )}

                {shareToast && (
                    <div className="focus-copied-toast" role="status">{shareToast}</div>
                )}
            </div>

            <div className="focus-progress-wrapper">
                <span className="focus-time curr">{displayedCurrentTime}</span>

                <div
                    ref={progressRef}
                    className={`focus-progress-container ${isDragging ? 'dragging' : ''}`}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onMouseEnter={() => setHovered(true)}
                    onMouseLeave={() => setHovered(false)}
                    role="slider"
                    aria-label={t('progressAria')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(displayedProgress)}
                    aria-valuetext={t('progressValueText', { current: displayedCurrentTime, total: totalTime })}
                    tabIndex={0}
                >
                    <div
                        className="focus-progress-fill"
                        style={{ width: `${displayedProgress}%` }}
                    />

                    {showPreview && (
                        <>
                            <div
                                className="focus-progress-tooltip"
                                style={{ left: thumbX }}
                                aria-hidden="true"
                            >
                                {formatTime(hoverFraction * duration)}
                            </div>
                            <div
                                className="focus-progress-thumb"
                                style={{ left: thumbX }}
                            />
                        </>
                    )}
                </div>

                <span className="focus-time total">{totalTime}</span>
            </div>
        </div>
    );
};

export default Player;

