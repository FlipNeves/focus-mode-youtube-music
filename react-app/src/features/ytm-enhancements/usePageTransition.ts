import { useEffect } from 'react';
import { watchDom } from '../../services/DomWatcher';

const ENTER_CLASS = 'fmp-page-enter';

export interface BrowseTransitionResolution {
    shouldAnimate: boolean;
    nextBrowseRoute: string;
}

export const resolveBrowseTransition = (
    lastBrowseRoute: string,
    nextPathname: string,
    nextSearch: string
): BrowseTransitionResolution => {
    if (nextPathname === '/watch' || nextPathname.startsWith('/watch/')) {
        return { shouldAnimate: false, nextBrowseRoute: lastBrowseRoute };
    }

    const nextRoute = `${nextPathname}${nextSearch}`;
    if (nextRoute === lastBrowseRoute) {
        return { shouldAnimate: false, nextBrowseRoute: lastBrowseRoute };
    }

    return { shouldAnimate: true, nextBrowseRoute: nextRoute };
};

export const usePageTransition = (enabled: boolean) => {
    useEffect(() => {
        if (!enabled) return;
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        let lastBrowseRoute =
            window.location.pathname === '/watch' || window.location.pathname.startsWith('/watch/')
                ? ''
                : window.location.pathname + window.location.search;
        let cleanupTimer: ReturnType<typeof setTimeout> | null = null;
        let rafId: number | null = null;

        const triggerTransition = () => {
            const resolution = resolveBrowseTransition(
                lastBrowseRoute,
                window.location.pathname,
                window.location.search
            );
            lastBrowseRoute = resolution.nextBrowseRoute;
            if (!resolution.shouldAnimate) return;

            const browse = document.querySelector<HTMLElement>('ytmusic-browse-response');
            if (!browse) return;

            browse.classList.remove(ENTER_CLASS);
            if (rafId !== null) cancelAnimationFrame(rafId);
            if (cleanupTimer !== null) clearTimeout(cleanupTimer);

            rafId = requestAnimationFrame(() => {
                rafId = null;
                browse.classList.add(ENTER_CLASS);
                cleanupTimer = setTimeout(() => {
                    cleanupTimer = null;
                    browse.classList.remove(ENTER_CLASS);
                }, 360);
            });
        };

        window.addEventListener('yt-navigate-finish', triggerTransition);
        window.addEventListener('popstate', triggerTransition);
        const stopWatching = watchDom(triggerTransition);

        return () => {
            window.removeEventListener('yt-navigate-finish', triggerTransition);
            window.removeEventListener('popstate', triggerTransition);
            stopWatching();
            if (rafId !== null) cancelAnimationFrame(rafId);
            if (cleanupTimer !== null) clearTimeout(cleanupTimer);
            document
                .querySelectorAll<HTMLElement>(`ytmusic-browse-response.${ENTER_CLASS}`)
                .forEach((el) => el.classList.remove(ENTER_CLASS));
        };
    }, [enabled]);
};
