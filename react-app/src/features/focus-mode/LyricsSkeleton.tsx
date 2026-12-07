import React from 'react';
import { useI18n } from '../../hooks/useI18n';

const LyricsSkeleton: React.FC = () => {
    const { t } = useI18n();
    const lines = [85, 70, 90, 60, 80, 75, 65, 95];

    return (
        <div className="lyrics-skeleton" role="status" aria-label={t('lyricsLoading')}>
            {lines.map((width, index) => (
                <div
                    key={index}
                    className="skeleton-line"
                    style={{
                        width: `${width}%`,
                        animationDelay: `${index * 0.1}s`,
                    }}
                />
            ))}
        </div>
    );
};

export default LyricsSkeleton;
