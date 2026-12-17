import { useEffect } from 'react';
import { SELECTORS } from '../../constants';
import { watchDom } from '../../services/DomWatcher';
import { setVolume } from '../../services/YTMBridge';

const readCurrentVolume = (): number => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const slider = document.querySelector(SELECTORS.VOLUME_SLIDER) as any;
    if (slider && typeof slider.value === 'number') {
        return slider.value;
    }
    const video = document.querySelector<HTMLVideoElement>(SELECTORS.VIDEO);
    if (video) {
        return video.muted ? 0 : Math.round(Math.sqrt(video.volume) * 100);
    }
    return 50;
};

/**
 * Permite ajustar o volume rolando o mouse sobre o controle de volume da player bar do YTM
 */
export const usePlayerBarWheelVolume = () => {
    useEffect(() => {
        let boundControls: HTMLElement | null = null;

        const handleWheel = (e: WheelEvent) => {
            const target = e.target as HTMLElement | null;
            if (!target?.closest('#volume-slider, .volume, .volume-slider')) return;

            e.preventDefault();
            const step = e.deltaY < 0 ? 5 : -5;
            const next = Math.max(0, Math.min(100, readCurrentVolume() + step));
            setVolume(next);
        };

        const bind = () => {
            const controls = document.querySelector<HTMLElement>(SELECTORS.RIGHT_CONTROLS);
            if (!controls || controls === boundControls) return;

            boundControls?.removeEventListener('wheel', handleWheel);
            controls.addEventListener('wheel', handleWheel, { passive: false });
            boundControls = controls;
        };

        const stopWatching = watchDom(bind);
        return () => {
            stopWatching();
            boundControls?.removeEventListener('wheel', handleWheel);
        };
    }, []);
};
