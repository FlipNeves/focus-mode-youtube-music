import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { watchDom } from '../../services/DomWatcher';
import { matchesPlaylistQuery } from '../../services/PlaylistFilterService';
import { useI18n } from '../../hooks/useI18n';
import './ytm-enhancements.css';

const HOST_ID = 'fmp-playlist-filter-host';
const HIDDEN_CLASS = 'fmp-filter-hidden';

const isPlaylistPage = (): boolean => window.location.pathname.includes('/playlist');

const findActivePlaylistShelf = (): HTMLElement | null => {
    const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
            'ytmusic-browse-response:not([hidden]) ytmusic-playlist-shelf-renderer, ytmusic-playlist-shelf-renderer'
        )
    );
    for (const shelf of candidates) {
        if (!shelf.closest('[hidden]')) {
            return shelf;
        }
    }
    return null;
};

const getShelfItems = (shelf: Element): HTMLElement[] =>
    Array.from(shelf.querySelectorAll<HTMLElement>('ytmusic-responsive-list-item-renderer'));

const clearShelfFilter = (shelf: Element) => {
    getShelfItems(shelf).forEach((item) => item.classList.remove(HIDDEN_CLASS));
};

const PlaylistFilterBar: React.FC = () => {
    const { t } = useI18n();
    const [target, setTarget] = useState<HTMLElement | null>(null);
    const [shelfEl, setShelfEl] = useState<Element | null>(null);
    const [query, setQuery] = useState('');
    const [counts, setCounts] = useState({ shown: 0, total: 0 });
    const lastHrefRef = useRef(window.location.href);

    useEffect(() => {
        const ensureHost = () => {
            if (window.location.href !== lastHrefRef.current) {
                lastHrefRef.current = window.location.href;
                setQuery('');
            }

            if (!isPlaylistPage()) {
                const stale = document.getElementById(HOST_ID);
                if (stale) {
                    const parentShelf = stale.closest('ytmusic-playlist-shelf-renderer');
                    if (parentShelf) clearShelfFilter(parentShelf);
                    stale.remove();
                }
                setTarget(null);
                setShelfEl(null);
                return;
            }

            const shelf = findActivePlaylistShelf();
            if (!shelf) {
                setTarget(null);
                setShelfEl(null);
                return;
            }

            const contents =
                shelf.querySelector<HTMLElement>(':scope > #contents') ??
                shelf.querySelector<HTMLElement>('#contents');
            if (!contents) {
                setTarget(null);
                setShelfEl(null);
                return;
            }

            const mountParent = contents.parentElement ?? shelf;
            setShelfEl(shelf);

            const existing = document.getElementById(HOST_ID);
            if (existing?.isConnected && existing.parentElement === mountParent) {
                setTarget((prev) => (prev === existing ? prev : existing));
                return;
            }

            existing?.remove();
            const host = document.createElement('div');
            host.id = HOST_ID;
            host.className = 'fmp-playlist-filter-host';
            if (contents.parentElement === mountParent) {
                mountParent.insertBefore(host, contents);
            } else {
                mountParent.prepend(host);
            }
            setTarget(host);
        };

        return watchDom(ensureHost);
    }, []);

    useEffect(() => {
        if (!shelfEl) return;

        const applyFilter = () => {
            const items = getShelfItems(shelfEl);
            let shown = 0;

            for (const item of items) {
                const title = item.querySelector('.title-column .title, .title')?.textContent?.trim() || '';
                const subtitle = item.querySelector('.secondary-flex-columns')?.textContent?.trim() || '';
                const matched = matchesPlaylistQuery(title, subtitle, query);
                item.classList.toggle(HIDDEN_CLASS, !matched);
                if (matched) shown++;
            }

            setCounts((prev) =>
                prev.shown === shown && prev.total === items.length
                    ? prev
                    : { shown, total: items.length }
            );
        };

        applyFilter();
        return watchDom(applyFilter);
    }, [shelfEl, query]);

    if (!target) return null;

    return ReactDOM.createPortal(
        <div className="fmp-playlist-filter-bar">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
            </svg>
            <input
                type="text"
                className="fmp-playlist-filter-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                    if (e.key === 'Escape' && query) {
                        e.stopPropagation();
                        setQuery('');
                    }
                }}
                placeholder={t('playlistFilterPlaceholder')}
                aria-label={t('playlistFilterPlaceholder')}
            />
            {query.trim() && (
                <>
                    <span className="fmp-playlist-filter-count">
                        {t('playlistFilterCount', { shown: counts.shown, total: counts.total })}
                    </span>
                    <button
                        type="button"
                        className="fmp-playlist-filter-clear"
                        onClick={() => setQuery('')}
                        title={t('playlistFilterClear')}
                        aria-label={t('playlistFilterClear')}
                    >
                        ×
                    </button>
                </>
            )}
        </div>,
        target
    );
};

export default PlaylistFilterBar;
