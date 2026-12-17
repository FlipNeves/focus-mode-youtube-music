import React from 'react';
import ReactDOM from 'react-dom';
import type { SongInfo } from '../../types';
import { useI18n } from '../../hooks/useI18n';
import pipCss from './styles/pip.css?inline';

export const PIP_STYLES = pipCss;

interface MiniPlayerPiPProps {
    container: HTMLElement | null;
    songInfo: SongInfo;
    isPlaying: boolean;
    isLiked: boolean;
    isMuted: boolean;
    activeLyricLine: string | null;
    onPlayPause: () => void;
    onNext: () => void;
    onPrev: () => void;
    onLike: () => void;
    onToggleMute: () => void;
    onSeek: (time: number) => void;
    onReturnToFocus: () => void;
}

const MiniPlayerPiP: React.FC<MiniPlayerPiPProps> = ({
    container,
    songInfo,
    isPlaying,
    isLiked,
    isMuted,
    activeLyricLine,
    onPlayPause,
    onNext,
    onPrev,
    onLike,
    onToggleMute,
    onSeek,
    onReturnToFocus,
}) => {
    const { t } = useI18n();

    if (!container) return null;

    const displayTitle = songInfo.title || t('defaultTitle');
    const displayArtist = songInfo.artist || t('defaultArtist');

    const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!songInfo.duration || songInfo.duration <= 0) return;
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0) return;
        const fraction = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
        onSeek(fraction * songInfo.duration);
    };

    return ReactDOM.createPortal(
        <div className="pip-shell">
            <div className="pip-top">
                {songInfo.albumArt ? (
                    <img src={songInfo.albumArt} alt="" className="pip-cover" />
                ) : (
                    <div className="pip-cover" aria-hidden="true" />
                )}

                <div className="pip-meta">
                    <span className="pip-title" title={displayTitle}>{displayTitle}</span>
                    <span className="pip-artist" title={displayArtist}>{displayArtist}</span>
                </div>

                <div className="pip-top-actions">
                    <button
                        type="button"
                        className={`pip-icon-btn ${isLiked ? 'liked' : ''}`}
                        onClick={onLike}
                        title={isLiked ? t('unlike') : t('like')}
                        aria-label={isLiked ? t('unlikeAria') : t('likeAria')}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-2z" />
                        </svg>
                    </button>

                    <button
                        type="button"
                        className="pip-icon-btn"
                        onClick={onReturnToFocus}
                        title={t('pipReturnToFocus')}
                        aria-label={t('pipReturnToFocus')}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M19 19H5V5h7V3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z" />
                        </svg>
                    </button>
                </div>
            </div>

            {activeLyricLine && (
                <div className="pip-lyric-line" title={activeLyricLine}>
                    {activeLyricLine}
                </div>
            )}

            <div className="pip-progress-row">
                <span className="pip-time curr">{songInfo.currentTime || '0:00'}</span>
                <div
                    className="pip-progress-track"
                    role="slider"
                    aria-label={t('progressAria')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(songInfo.progress || 0)}
                    onClick={handleProgressClick}
                >
                    <div className="pip-progress-fill" style={{ width: `${songInfo.progress || 0}%` }} />
                </div>
                <span className="pip-time">{songInfo.totalTime || '0:00'}</span>
            </div>

            <div className="pip-controls">
                <button
                    type="button"
                    className="pip-ctrl-btn"
                    onClick={onToggleMute}
                    title={isMuted ? t('unmute') : t('mute')}
                    aria-label={isMuted ? t('unmuteAria') : t('muteAria')}
                >
                    {isMuted ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                        </svg>
                    )}
                </button>

                <button type="button" className="pip-ctrl-btn" onClick={onPrev} title={t('previous')} aria-label={t('previousAria')}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 6h2v12H6zm3.5 6l8.5 6V6z" />
                    </svg>
                </button>

                <button
                    type="button"
                    className="pip-ctrl-btn primary"
                    onClick={onPlayPause}
                    title={isPlaying ? t('pause') : t('play')}
                    aria-label={isPlaying ? t('pauseMusic') : t('playMusic')}
                >
                    {isPlaying ? (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M8 5v14l11-7z" />
                        </svg>
                    )}
                </button>

                <button type="button" className="pip-ctrl-btn" onClick={onNext} title={t('next')} aria-label={t('nextAria')}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
                    </svg>
                </button>
            </div>
        </div>,
        container
    );
};

export default MiniPlayerPiP;
