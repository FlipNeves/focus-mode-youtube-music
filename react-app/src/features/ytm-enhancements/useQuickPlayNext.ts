import { useEffect, useRef } from 'react';
import { watchDom } from '../../services/DomWatcher';
import { playNext } from '../../services/YTMBridge';
import { extractPlaylistIdFromHref, extractVideoIdFromHref } from '../../services/PlaylistFilterService';
import { useI18n } from '../../hooks/useI18n';

const PLUS_ICON_PATH = 'M14 10H2v2h12v-2zm0-4H2v2h12V6zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zM2 16h8v-2H2v2z';
const CHECK_ICON_PATH = 'M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z';

interface PlayTarget {
    videoId?: string;
    playlistId?: string;
}

const resolveTarget = (el: HTMLElement): PlayTarget | null => {
    const dataVideoId = el.dataset.fmpVideoId;
    if (dataVideoId) return { videoId: dataVideoId };

    const dataPlaylistId = el.dataset.fmpPlaylistId;
    if (dataPlaylistId) return { playlistId: dataPlaylistId };

    const watchLink = el.querySelector<HTMLAnchorElement>('a[href*="watch?v="]');
    const videoId = extractVideoIdFromHref(watchLink?.getAttribute('href'));
    if (videoId) return { videoId };

    const links = el.querySelectorAll<HTMLAnchorElement>('a[href]');
    for (const link of Array.from(links)) {
        const playlistId = extractPlaylistIdFromHref(link.getAttribute('href'));
        if (playlistId) return { playlistId };
    }

    return null;
};

const setButtonIcon = (btn: HTMLButtonElement, pathD: string) => {
    const svg = btn.querySelector('svg path');
    if (svg) svg.setAttribute('d', pathD);
};

const createQuickButton = (
    extraClass: string,
    label: string,
    onClick: (btn: HTMLButtonElement) => void
): HTMLButtonElement => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `fmp-quick-queue-btn ${extraClass}`;
    btn.title = label;
    btn.setAttribute('aria-label', label);

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', PLUS_ICON_PATH);
    svg.appendChild(path);
    btn.appendChild(svg);

    const stopPolymerGesture = (e: Event) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof e.stopImmediatePropagation === 'function') {
            e.stopImmediatePropagation();
        }
    };

    for (const evt of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'touchstart', 'touchend'] as const) {
        btn.addEventListener(evt, stopPolymerGesture);
    }

    btn.addEventListener('click', (e) => {
        stopPolymerGesture(e);
        btn.blur();
        onClick(btn);
    });

    return btn;
};

const removeAllQuickButtons = () => {
    document.querySelectorAll('.fmp-quick-queue-btn').forEach((btn) => btn.remove());
    document
        .querySelectorAll<HTMLElement>(
            'ytmusic-responsive-list-item-renderer[data-fmp-quick-queue], ytmusic-two-row-item-renderer[data-fmp-quick-queue]'
        )
        .forEach((el) => {
            delete el.dataset.fmpQuickQueue;
        });
};

export const useQuickPlayNext = (enabled: boolean) => {
    const { t } = useI18n();
    const tRef = useRef(t);
    useEffect(() => {
        tRef.current = t;
    }, [t]);

    useEffect(() => {
        if (!enabled) {
            removeAllQuickButtons();
            return;
        }

        let lastScanSent = 0;
        const requestTargetScan = () => {
            const now = Date.now();
            if (now - lastScanSent < 400) return;
            lastScanSent = now;
            window.postMessage({ type: 'YTM_SCAN_PLAY_TARGETS' }, window.location.origin);
        };

        const handleQueueClick = (hostEl: HTMLElement, buttonEl: HTMLButtonElement) => {
            const target = resolveTarget(hostEl);
            if (!target) return;

            const toast = target.videoId
                ? tRef.current('playNextTrackToast')
                : tRef.current('playNextPlaylistToast');

            void playNext(target, toast).then((ok) => {
                if (!ok || !buttonEl.isConnected) return;
                buttonEl.dataset.state = 'added';
                buttonEl.title = tRef.current('quickPlayNextAdded');
                setButtonIcon(buttonEl, CHECK_ICON_PATH);
                setTimeout(() => {
                    if (!buttonEl.isConnected) return;
                    delete buttonEl.dataset.state;
                    buttonEl.title = tRef.current('quickPlayNextTitle');
                    setButtonIcon(buttonEl, PLUS_ICON_PATH);
                }, 1500);
            });
        };

        const enhanceItems = () => {
            requestTargetScan();

            const rows = document.querySelectorAll<HTMLElement>('ytmusic-responsive-list-item-renderer');
            for (const row of Array.from(rows)) {
                if (row.closest('ytmusic-search-box, ytmusic-add-to-playlist-renderer')) continue;
                if (row.dataset.fmpQuickQueue === 'true' && row.querySelector('.fmp-row-queue-btn')) {
                    continue;
                }
                if (!resolveTarget(row)) continue;

                row.dataset.fmpQuickQueue = 'true';
                const menuRenderer = Array.from(row.children).find(
                    (child) => child.tagName.toLowerCase() === 'ytmusic-menu-renderer'
                );
                const extraClass = menuRenderer ? 'fmp-row-queue-btn fmp-row-queue-btn-inline' : 'fmp-row-queue-btn';
                const btn = createQuickButton(extraClass, tRef.current('quickPlayNextTitle'), (buttonEl) =>
                    handleQueueClick(row, buttonEl)
                );
                if (menuRenderer) {
                    row.insertBefore(btn, menuRenderer);
                } else {
                    row.appendChild(btn);
                }
            }

            const cards = document.querySelectorAll<HTMLElement>('ytmusic-two-row-item-renderer');
            for (const card of Array.from(cards)) {
                if (card.dataset.fmpQuickQueue === 'true' && card.querySelector('.fmp-card-queue-btn')) {
                    continue;
                }
                if (!resolveTarget(card)) continue;

                const mediaWrap =
                    card.querySelector<HTMLElement>('.image-wrapper') ||
                    card.querySelector<HTMLElement>('ytmusic-thumbnail-renderer');
                if (!mediaWrap) continue;

                card.dataset.fmpQuickQueue = 'true';
                const btn = createQuickButton('fmp-card-queue-btn', tRef.current('quickPlayNextTitle'), (buttonEl) =>
                    handleQueueClick(card, buttonEl)
                );
                mediaWrap.appendChild(btn);
            }
        };

        requestTargetScan();
        const stopWatching = watchDom(enhanceItems);
        return () => {
            stopWatching();
            removeAllQuickButtons();
        };
    }, [enabled]);
};
