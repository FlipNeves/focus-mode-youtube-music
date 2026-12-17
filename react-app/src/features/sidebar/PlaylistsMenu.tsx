import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import './sidebar.css';
import { SELECTORS } from '../../constants';
import { getSidebarPlaylists, openSidebarPlaylist, type SidebarPlaylist } from '../../services/PlaylistService';
import {
    getPlaylistKey,
    loadPinnedPlaylists,
    savePinnedPlaylists,
    sortPlaylistsWithPins,
    togglePinKey,
} from '../../services/PinnedPlaylistsService';
import { matchesPlaylistQuery } from '../../services/PlaylistFilterService';
import { watchDom } from '../../services/DomWatcher';
import { useAutoCollapseSidebar } from '../../hooks/useAutoCollapseSidebar';
import { usePreferences } from '../../hooks/usePreferences';
import { useI18n } from '../../hooks/useI18n';

/**
 * PlaylistsMenu - Acesso minimalista às playlists com o menu lateral recolhido
 *
 * Injeta um ícone na nav bar do YTM; ao passar o mouse (ou clicar), abre um
 * popover com as playlists lidas do guide. Substitui a necessidade de expandir
 * o menu lateral, que fica recolhido por useAutoCollapseSidebar (preferência).
 */
const PlaylistsMenu: React.FC = () => {
    const [target, setTarget] = useState<Element | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [playlists, setPlaylists] = useState<SidebarPlaylist[]>([]);
    const [pinnedKeys, setPinnedKeys] = useState<string[]>([]);
    const [query, setQuery] = useState('');
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const { preferences } = usePreferences();
    const { t } = useI18n();

    useAutoCollapseSidebar(preferences.collapseSidebar);

    useEffect(() => {
        // Mesmo padrão dos demais botões injetados: recria o container se a SPA re-renderizar
        const ensureContainer = () => {
            // Posição preferida: no rail recolhido, abaixo de "Biblioteca"
            // (#mini-guide só existe com o menu recolhido)
            const miniItems =
                document.querySelector(SELECTORS.MINI_GUIDE_PRIMARY_ITEMS) ||
                document.querySelector(SELECTORS.MINI_GUIDE_ITEMS);

            const existing = document.getElementById('btn-playlists-menu-container');
            if (existing?.isConnected) {
                const isInMiniGuide = !!existing.closest('#mini-guide');
                // Já está no lugar preferido, ou ainda não há rail para onde migrar
                if (isInMiniGuide || !miniItems) return;
                existing.remove();
            }

            const container = document.createElement('div');
            container.id = 'btn-playlists-menu-container';
            container.className = 'playlists-menu-container';

            if (miniItems) {
                container.classList.add('in-mini-guide');
                miniItems.appendChild(container);
                setTarget(container);
                return;
            }

            // Fallback (rail ainda não montado): nav bar, ao lado das setas
            const navButtons = document.getElementById('btn-browser-nav-container');
            if (navButtons?.isConnected) {
                navButtons.insertAdjacentElement('afterend', container);
                setTarget(container);
                return;
            }
            const leftContent = document.querySelector(SELECTORS.NAV_LEFT);
            if (leftContent) {
                leftContent.insertBefore(container, leftContent.children[1] ?? null);
                setTarget(container);
            }
        };

        return watchDom(ensureContainer);
    }, []);

    useEffect(() => {
        void loadPinnedPlaylists().then(setPinnedKeys);
    }, []);

    useEffect(() => {
        return () => {
            if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
        };
    }, []);

    useEffect(() => {
        if (!isOpen) return;

        const handlePointerDown = (event: MouseEvent) => {
            const node = event.target as Node;
            if (!dropdownRef.current?.contains(node) && !buttonRef.current?.contains(node)) {
                setIsOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setIsOpen(false);
        };

        document.addEventListener('mousedown', handlePointerDown, true);
        document.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [isOpen]);

    const open = () => {
        if (closeTimeoutRef.current) {
            clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
        setPlaylists(getSidebarPlaylists());
        const rect = buttonRef.current?.getBoundingClientRect();
        if (rect) {
            const isInSidebar = !!buttonRef.current?.closest('#mini-guide');
            // No rail lateral o popover abre para a direita; na nav bar, para baixo
            setPosition(isInSidebar
                ? { top: Math.max(8, Math.round(rect.top)), left: Math.round(rect.right + 10) }
                : { top: rect.bottom + 8, left: rect.left });
        }
        setIsOpen(true);
    };

    const pinnedSet = new Set(pinnedKeys);
    const orderedPlaylists = sortPlaylistsWithPins(playlists, pinnedSet);
    const filteredPlaylists = orderedPlaylists.filter((playlist) =>
        matchesPlaylistQuery(playlist.title, playlist.subtitle, query)
    );

    const handleTogglePin = (e: React.MouseEvent, playlist: SidebarPlaylist) => {
        e.stopPropagation();
        const key = getPlaylistKey(playlist);
        const next = togglePinKey(pinnedKeys, key);
        setPinnedKeys(next);
        void savePinnedPlaylists(next);
    };

    const scheduleClose = () => {
        if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
        closeTimeoutRef.current = setTimeout(() => setIsOpen(false), 250);
    };

    const handleSelect = (playlist: SidebarPlaylist) => {
        setIsOpen(false);
        openSidebarPlaylist(playlist);
    };

    const goToLibrary = () => {
        setIsOpen(false);
        const libraryLink = document.querySelector<HTMLElement>(
            'ytmusic-guide-entry-renderer a[href="/library"], ytmusic-guide-entry-renderer a[href*="library"], #mini-guide-renderer a[href*="library"]'
        );
        if (libraryLink) {
            libraryLink.click();
            return;
        }
        window.location.href = 'https://music.youtube.com/library/playlists';
    };

    if (!target) {
        return null;
    }

    const trigger = ReactDOM.createPortal(
        <div
            className="playlists-menu"
            onMouseEnter={open}
            onMouseLeave={scheduleClose}
        >
            <button
                ref={buttonRef}
                className="playlists-menu-btn"
                title={t('playlists')}
                aria-label={t('showPlaylistsAria')}
                aria-haspopup="menu"
                aria-expanded={isOpen}
                onClick={() => (isOpen ? setIsOpen(false) : open())}
            >
                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                    <path d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zm14-8v8.18c-.31-.11-.65-.18-1-.18-1.66 0-3 1.34-3 3s1.34 3 3 3 3-1.34 3-3V10h3V8h-5z" />
                </svg>
                <span className="playlists-menu-label">{t('playlists')}</span>
            </button>
        </div>,
        target
    );

    const dropdown = isOpen && position
        ? ReactDOM.createPortal(
            (
                <div
                    ref={dropdownRef}
                    className="playlists-dropdown"
                    role="menu"
                    style={{ top: position.top, left: position.left }}
                    onMouseEnter={open}
                    onMouseLeave={scheduleClose}
                >
                    <div className="playlists-dropdown-header">{t('playlists')}</div>

                    {playlists.length > 5 && (
                        <input
                            type="text"
                            className="playlists-search-input"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder={t('playlistsSearchPlaceholder')}
                            aria-label={t('playlistsSearchPlaceholder')}
                        />
                    )}

                    {filteredPlaylists.length > 0 ? (
                        <div className="playlists-dropdown-list">
                            {filteredPlaylists.map((playlist) => {
                                const key = getPlaylistKey(playlist);
                                const isPinned = pinnedSet.has(key);
                                return (
                                    <div key={key} className="playlist-row">
                                        <button
                                            className="playlist-item"
                                            role="menuitem"
                                            onClick={() => handleSelect(playlist)}
                                        >
                                            <span className="playlist-item-title">{playlist.title}</span>
                                            {playlist.subtitle && (
                                                <span className="playlist-item-subtitle">{playlist.subtitle}</span>
                                            )}
                                        </button>
                                        <button
                                            type="button"
                                            className={`playlist-pin-btn ${isPinned ? 'pinned' : ''}`}
                                            title={isPinned ? t('playlistUnpinAria') : t('playlistPinAria')}
                                            aria-label={isPinned ? t('playlistUnpinAria') : t('playlistPinAria')}
                                            aria-pressed={isPinned}
                                            onClick={(e) => handleTogglePin(e, playlist)}
                                        >
                                            <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                                                <path d={isPinned
                                                    ? 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z'
                                                    : 'M22 9.24l-7.19-.62L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21 12 17.27 18.18 21l-1.63-7.03L22 9.24zM12 15.4l-3.76 2.27 1-4.28-3.32-2.88 4.38-.38L12 6.1l1.71 4.04 4.38.38-3.32 2.88 1 4.28L12 15.4z'}
                                                />
                                            </svg>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <p className="playlists-empty">{t('noPlaylistsFound')}</p>
                    )}

                    <button className="playlists-library-link" role="menuitem" onClick={goToLibrary}>
                        {t('viewFullLibrary')}
                    </button>
                </div>
            ),
            document.body
        )
        : null;

    return (
        <>
            {trigger}
            {dropdown}
        </>
    );
};

export default PlaylistsMenu;
