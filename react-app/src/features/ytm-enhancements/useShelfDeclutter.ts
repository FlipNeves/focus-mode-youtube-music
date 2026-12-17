import { useEffect } from 'react';
import { watchDom } from '../../services/DomWatcher';
import { isDeclutterablePath, shouldHideShelf } from '../../services/ShelfFilterService';

const DECLUTTERED_CLASS = 'fmp-decluttered-shelf';
const SHELF_SELECTOR = 'ytmusic-carousel-shelf-renderer, ytmusic-shelf-renderer';
const HEADER_TITLE_SELECTOR =
    'ytmusic-carousel-shelf-basic-header-renderer h2, ytmusic-carousel-shelf-basic-header-renderer .title, .header .title, h2.title';

const clearAllDecluttered = () => {
    document.querySelectorAll(`.${DECLUTTERED_CLASS}`).forEach((el) => {
        el.classList.remove(DECLUTTERED_CLASS);
    });
};

export const useShelfDeclutter = (cleanHome: boolean, hidePodcasts: boolean) => {
    useEffect(() => {
        if (!cleanHome && !hidePodcasts) {
            clearAllDecluttered();
            return;
        }

        const applyDeclutter = () => {
            if (!isDeclutterablePath(window.location.pathname)) {
                clearAllDecluttered();
                return;
            }

            const shelves = document.querySelectorAll<HTMLElement>(SHELF_SELECTOR);
            for (const shelf of Array.from(shelves)) {
                const headerEl = shelf.querySelector<HTMLElement>(HEADER_TITLE_SELECTOR);
                const title = headerEl?.textContent?.trim() || '';
                const hasShortsLinks = Boolean(
                    shelf.querySelector('a[href*="/shorts"], a[href*="samples"], ytmusic-reel-item-renderer')
                );
                const hide = shouldHideShelf(title, hasShortsLinks, { cleanHome, hidePodcasts });
                shelf.classList.toggle(DECLUTTERED_CLASS, hide);
            }
        };

        const stopWatching = watchDom(applyDeclutter);
        return () => {
            stopWatching();
            clearAllDecluttered();
        };
    }, [cleanHome, hidePodcasts]);
};
