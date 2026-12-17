import { useEffect } from 'react';
import { watchDom } from '../services/DomWatcher';
import { extractColor, toCssColor } from '../services/ColorService';
import type { RGB } from '../types';

const HERO_SELECTOR = 'ytmusic-responsive-header-renderer, ytmusic-detail-header-renderer';
const HERO_IMG_SELECTOR = 'ytmusic-thumbnail-renderer img, img.image';
const MAX_CACHE_SIZE = 40;

const heroColorCache = new Map<string, RGB>();

export const isValidHeroImageSrc = (src: string | null | undefined): src is string => {
    if (!src) return false;
    const trimmed = src.trim();
    if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('about:')) {
        return false;
    }
    return trimmed.startsWith('https://') || trimmed.startsWith('http://') || trimmed.startsWith('//');
};

export const formatRgbTriplet = (rgb: RGB): string => `${rgb.r}, ${rgb.g}, ${rgb.b}`;

const applyHeroCssVars = (header: HTMLElement, rgb: RGB) => {
    header.style.setProperty('--fmp-hero-accent-rgb', formatRgbTriplet(rgb));
    header.style.setProperty('--fmp-hero-accent', toCssColor(rgb));
};

const clearAllHeroColors = () => {
    document.querySelectorAll<HTMLElement>('[data-fmp-hero-src]').forEach((header) => {
        header.style.removeProperty('--fmp-hero-accent-rgb');
        header.style.removeProperty('--fmp-hero-accent');
        delete header.dataset.fmpHeroSrc;
    });
};

const cacheHeroColor = (src: string, rgb: RGB) => {
    if (heroColorCache.size >= MAX_CACHE_SIZE) {
        const firstKey = heroColorCache.keys().next().value;
        if (firstKey !== undefined) {
            heroColorCache.delete(firstKey);
        }
    }
    heroColorCache.set(src, rgb);
};

export const useBrowseHeroColor = (enabled: boolean) => {
    useEffect(() => {
        if (!enabled) {
            clearAllHeroColors();
            return;
        }

        let active = true;

        const scanHeaders = () => {
            const headers = document.querySelectorAll<HTMLElement>(HERO_SELECTOR);
            for (const header of Array.from(headers)) {
                if (header.closest('[hidden]')) continue;

                const img = header.querySelector<HTMLImageElement>(HERO_IMG_SELECTOR);
                const src = img?.currentSrc || img?.getAttribute('src');
                if (!isValidHeroImageSrc(src)) continue;
                if (header.dataset.fmpHeroSrc === src) continue;

                header.dataset.fmpHeroSrc = src;

                const cached = heroColorCache.get(src);
                if (cached) {
                    applyHeroCssVars(header, cached);
                    continue;
                }

                void extractColor(src).then((rgb) => {
                    if (!active || !rgb) return;
                    cacheHeroColor(src, rgb);
                    if (header.isConnected && header.dataset.fmpHeroSrc === src) {
                        applyHeroCssVars(header, rgb);
                    }
                });
            }
        };

        const unwatch = watchDom(scanHeaders);

        return () => {
            active = false;
            unwatch();
            clearAllHeroColors();
        };
    }, [enabled]);
};
