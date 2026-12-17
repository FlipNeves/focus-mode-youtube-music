import React from 'react';
import type { RepeatMode } from '../../types';
import { useI18n } from '../../hooks/useI18n';

interface ControlsProps {
    isPlaying: boolean;
    onPlayPause: () => void;
    onNext: () => void;
    onPrev: () => void;
    volume: number;
    isMuted: boolean;
    onVolumeChange: (value: number) => void;
    onToggleMute: () => void;
    repeatMode: RepeatMode;
    isShuffled: boolean;
    onCycleRepeat: () => void;
    onShuffle: () => void;
    showLyrics?: boolean;
    onToggleLyrics?: () => void;
}

const Controls: React.FC<ControlsProps> = ({
    isPlaying,
    onPlayPause,
    onNext,
    onPrev,
    volume,
    isMuted,
    onVolumeChange,
    onToggleMute,
    repeatMode,
    isShuffled,
    onCycleRepeat,
    onShuffle,
    showLyrics,
    onToggleLyrics,
}) => {
    const { t } = useI18n();
    const effectiveMuted = isMuted || volume === 0;
    const repeatLabel =
        repeatMode === 'one'
            ? t('repeatOne')
            : repeatMode === 'all'
                ? t('repeatAll')
                : t('repeatOff');

    return (
        <div className="focus-controls">
            {onToggleLyrics && (
                <button
                    className={`focus-btn lyrics-toggle ${showLyrics ? 'active' : ''}`}
                    title={showLyrics ? t('hideLyrics') : t('showLyrics')}
                    aria-label={showLyrics ? t('hideLyricsAria') : t('showLyricsAria')}
                    aria-pressed={showLyrics}
                    onClick={onToggleLyrics}
                >
                    <svg viewBox="0 0 24 24" fill={showLyrics ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                        <path d="M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z" fill={showLyrics ? "currentColor" : "none"} />
                    </svg>
                </button>
            )}

            <button
                className={`focus-btn secondary-control shuffle ${isShuffled ? 'active' : ''}`}
                title={t('shuffle')}
                aria-label={t('shuffleAria')}
                aria-pressed={isShuffled}
                onClick={onShuffle}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z" />
                </svg>
            </button>

            <button className="focus-btn prev" title={t('previous')} aria-label={t('previousAria')} onClick={onPrev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h2v12H6zm3.5 6l8.5 6V6z"></path></svg>
            </button>
            <button className="focus-btn play-pause" title={isPlaying ? t('pause') : t('play')} aria-label={isPlaying ? t('pauseMusic') : t('playMusic')} onClick={onPlayPause}>
                <svg viewBox="0 0 24 24" className="icon-play" style={{ display: isPlaying ? 'none' : 'block' }} aria-hidden="true"><path d="M8 5v14l11-7z"></path></svg>
                <svg viewBox="0 0 24 24" className="icon-pause" style={{ display: isPlaying ? 'block' : 'none' }} aria-hidden="true"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"></path></svg>
            </button>
            <button className="focus-btn next" title={t('next')} aria-label={t('nextAria')} onClick={onNext}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"></path></svg>
            </button>

            <button
                className={`focus-btn secondary-control repeat ${repeatMode !== 'off' ? 'active' : ''}`}
                title={repeatLabel}
                aria-label={t('repeatCycleAria', { mode: repeatLabel })}
                aria-pressed={repeatMode !== 'off'}
                onClick={onCycleRepeat}
            >
                {repeatMode === 'one' ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z" />
                    </svg>
                ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z" />
                    </svg>
                )}
            </button>

            <div className="focus-volume-container">
                <button
                    type="button"
                    className={`focus-btn volume-btn ${effectiveMuted ? 'muted' : ''}`}
                    onClick={onToggleMute}
                    title={effectiveMuted ? t('unmute') : t('mute')}
                    aria-label={effectiveMuted ? t('unmuteAria') : t('muteAria')}
                    aria-pressed={effectiveMuted}
                >
                    {effectiveMuted ? (
                        <svg viewBox="0 0 24 24" className="volume-icon" fill="currentColor" aria-hidden="true">
                            <path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z" />
                        </svg>
                    ) : volume < 50 ? (
                        <svg viewBox="0 0 24 24" className="volume-icon" fill="currentColor" aria-hidden="true">
                            <path d="M18.5 12c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM5 9v6h4l5 5V4L9 9H5z" />
                        </svg>
                    ) : (
                        <svg viewBox="0 0 24 24" className="volume-icon" fill="currentColor" aria-hidden="true">
                            <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z" />
                        </svg>
                    )}
                </button>
                <input
                    type="range"
                    min="0"
                    max="100"
                    value={isMuted ? 0 : volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    className="focus-volume-slider"
                    aria-label={t('volumeAria', { volume: isMuted ? 0 : volume })}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={isMuted ? 0 : volume}
                />
            </div>
        </div>
    );
};

export default Controls;
