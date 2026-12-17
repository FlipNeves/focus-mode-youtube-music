import type { RefObject } from 'react';
import type { RepeatMode, SongInfo } from '../../types';
import { useI18n } from '../../hooks/useI18n';
import Controls from './Controls';
import Player from './Player';
import Visualizer from './Visualizer';

interface FocusPlayerProps {
    visualizerRef: RefObject<HTMLDivElement | null>;
    songInfo: SongInfo;
    isPlaying: boolean;
    volume: number;
    isMuted: boolean;
    isLiked: boolean;
    repeatMode: RepeatMode;
    isShuffled: boolean;
    onVolumeChange: (value: number) => void;
    onToggleMute: () => void;
    onLike: () => void;
    onCycleRepeat: () => void;
    onShuffle: () => void;
    onSeek: (time: number) => void;
    onPlayPause: () => void;
    onNext: () => void;
    onPrev: () => void;
    onArtistClick: () => void;
    showLyrics: boolean;
    onToggleLyrics: () => void;
    canToggleVideo: boolean;
    showVideo: boolean;
    onToggleVideo: () => void;
}

/**
 * FocusPlayer - Main player UI in focus mode
 */
const FocusPlayer = ({
    visualizerRef,
    songInfo,
    isPlaying,
    volume,
    isMuted,
    isLiked,
    repeatMode,
    isShuffled,
    onVolumeChange,
    onToggleMute,
    onLike,
    onCycleRepeat,
    onShuffle,
    onSeek,
    onPlayPause,
    onNext,
    onPrev,
    onArtistClick,
    showLyrics,
    onToggleLyrics,
    canToggleVideo,
    showVideo,
    onToggleVideo,
}: FocusPlayerProps) => {
    const { t } = useI18n();

    return (
        <div className="focus-player">
            <Visualizer ref={visualizerRef} />
            {canToggleVideo && (
                <div className="focus-av-toggle" role="group" aria-label={t('avToggleAria')}>
                    <button
                        className={`focus-av-btn ${!showVideo ? 'active' : ''}`}
                        aria-pressed={!showVideo}
                        onClick={() => showVideo && onToggleVideo()}
                    >
                        {t('musicMode')}
                    </button>
                    <button
                        className={`focus-av-btn ${showVideo ? 'active' : ''}`}
                        aria-pressed={showVideo}
                        onClick={() => !showVideo && onToggleVideo()}
                    >
                        {t('videoMode')}
                    </button>
                </div>
            )}
            <Player
                albumArt={songInfo.albumArt || ''}
                title={songInfo.title || ''}
                artist={songInfo.artist || ''}
                currentTime={songInfo.currentTime || '0:00'}
                totalTime={songInfo.totalTime || '0:00'}
                progress={songInfo.progress || 0}
                duration={songInfo.duration || 0}
                isLiked={isLiked}
                isPlaying={isPlaying}
                onLike={onLike}
                onSeek={onSeek}
                onPlayPause={onPlayPause}
                onArtistClick={onArtistClick}
            />
            <Controls
                isPlaying={isPlaying}
                onPlayPause={onPlayPause}
                onNext={onNext}
                onPrev={onPrev}
                volume={volume}
                isMuted={isMuted}
                onVolumeChange={onVolumeChange}
                onToggleMute={onToggleMute}
                repeatMode={repeatMode}
                isShuffled={isShuffled}
                onCycleRepeat={onCycleRepeat}
                onShuffle={onShuffle}
                showLyrics={showLyrics}
                onToggleLyrics={onToggleLyrics}
            />
        </div>
    );
};

export default FocusPlayer;
