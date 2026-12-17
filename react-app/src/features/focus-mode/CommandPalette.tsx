import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { getUpcomingTracks, playQueueTrack, type QueueTrack } from '../../services/QueueService';
import { getSidebarPlaylists, openSidebarPlaylist, type SidebarPlaylist } from '../../services/PlaylistService';
import { sessionService } from '../../services/SessionService';
import type { SessionSummary } from '../../types/sessions';
import { useI18n } from '../../hooks/useI18n';
import { openSettingsModal } from '../settings/settingsModalEvents';

type PaletteItem =
    | { kind: 'action'; key: string; title: string; subtitle?: string; badge?: string; run: () => void }
    | { kind: 'session'; key: string; title: string; subtitle?: string; badge?: string; session: SessionSummary }
    | { kind: 'queue'; key: string; title: string; subtitle: string; badge?: string; track: QueueTrack }
    | { kind: 'playlist'; key: string; title: string; subtitle: string; playlist: SidebarPlaylist };

interface CommandPaletteProps {
    pipSupported: boolean;
    onClose: () => void;
    onToggleFocusMode: () => void;
    onTogglePiP: () => void;
    onExitFocusForNavigation: () => void;
}

const clickSpaLink = (selectors: string[], fallbackUrl: string) => {
    for (const selector of selectors) {
        const el = document.querySelector<HTMLElement>(selector);
        if (el) {
            el.click();
            return;
        }
    }
    window.location.href = fallbackUrl;
};

const CommandPalette: React.FC<CommandPaletteProps> = ({
    pipSupported,
    onClose,
    onToggleFocusMode,
    onTogglePiP,
    onExitFocusForNavigation,
}) => {
    const { t } = useI18n();
    const [query, setQuery] = useState('');
    const [activeIndex, setActiveIndex] = useState(0);
    const [sessions, setSessions] = useState<SessionSummary[]>([]);
    const inputRef = useRef<HTMLInputElement>(null);

    const [snapshot] = useState(() => ({
        queue: getUpcomingTracks(40),
        playlists: getSidebarPlaylists(),
    }));

    useEffect(() => {
        inputRef.current?.focus();
        void sessionService.getSessions().then(setSessions);
    }, []);

    const items = useMemo<PaletteItem[]>(() => {
        const needle = query.trim().toLowerCase();
        const result: PaletteItem[] = [];

        const actions: PaletteItem[] = [
            {
                kind: 'action',
                key: 'act-focus',
                title: t('commandActionFocusMode'),
                badge: 'Alt+Shift+F',
                run: () => {
                    onClose();
                    onToggleFocusMode();
                },
            },
            ...(pipSupported
                ? [{
                    kind: 'action' as const,
                    key: 'act-pip',
                    title: t('commandActionPiP'),
                    badge: 'I',
                    run: () => {
                        onClose();
                        onTogglePiP();
                    },
                }]
                : []),
            {
                kind: 'action',
                key: 'act-home',
                title: t('commandActionHome'),
                run: () => {
                    onClose();
                    onExitFocusForNavigation();
                    clickSpaLink(
                        ['ytmusic-guide-entry-renderer a[href="/"]', '#mini-guide-renderer a[href="/"]'],
                        'https://music.youtube.com/'
                    );
                },
            },
            {
                kind: 'action',
                key: 'act-library',
                title: t('commandActionLibrary'),
                run: () => {
                    onClose();
                    onExitFocusForNavigation();
                    clickSpaLink(
                        ['ytmusic-guide-entry-renderer a[href="/library"]', '#mini-guide-renderer a[href*="library"]'],
                        'https://music.youtube.com/library'
                    );
                },
            },
            {
                kind: 'action',
                key: 'act-liked',
                title: t('commandActionLiked'),
                run: () => {
                    onClose();
                    onExitFocusForNavigation();
                    clickSpaLink(
                        ['ytmusic-guide-entry-renderer a[href*="list=LM"]'],
                        'https://music.youtube.com/playlist?list=LM'
                    );
                },
            },
            {
                kind: 'action',
                key: 'act-options',
                title: t('commandActionOptions'),
                run: () => {
                    onClose();
                    openSettingsModal('ytm');
                },
            },
        ];

        for (const action of actions) {
            if (!needle || action.title.toLowerCase().includes(needle)) {
                result.push(action);
            }
        }

        if (sessions.length > 1) {
            for (const session of sessions) {
                if (session.isSelf) continue;
                if (!needle || session.title.toLowerCase().includes(needle)) {
                    result.push({
                        kind: 'session',
                        key: `s-${session.windowId}`,
                        title: session.title,
                        badge: session.isAudible ? t('sessionPlayingBadge') : undefined,
                        session,
                    });
                }
            }
        }

        snapshot.queue.forEach((track, index) => {
            if (
                !needle ||
                track.title.toLowerCase().includes(needle) ||
                track.artist.toLowerCase().includes(needle)
            ) {
                result.push({
                    kind: 'queue',
                    key: `q-${track.title}-${index}`,
                    title: track.title,
                    subtitle: track.artist,
                    badge: track.duration || undefined,
                    track,
                });
            }
        });

        snapshot.playlists.forEach((playlist, index) => {
            if (
                !needle ||
                playlist.title.toLowerCase().includes(needle) ||
                playlist.subtitle.toLowerCase().includes(needle)
            ) {
                result.push({
                    kind: 'playlist',
                    key: `p-${playlist.href || playlist.title}-${index}`,
                    title: playlist.title,
                    subtitle: playlist.subtitle,
                    playlist,
                });
            }
        });

        return result;
    }, [query, snapshot, sessions, pipSupported, t, onClose, onToggleFocusMode, onTogglePiP, onExitFocusForNavigation]);

    const safeActiveIndex = items.length > 0 ? Math.min(activeIndex, items.length - 1) : 0;

    const selectItem = (item: PaletteItem) => {
        if (item.kind === 'action') {
            item.run();
            return;
        }
        if (item.kind === 'session') {
            sessionService.activateSession(item.session.windowId);
            onClose();
            return;
        }
        if (item.kind === 'queue') {
            playQueueTrack(item.track);
            onClose();
            return;
        }
        onClose();
        onExitFocusForNavigation();
        openSidebarPlaylist(item.playlist);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        e.stopPropagation();

        if (e.key === 'Escape') {
            e.preventDefault();
            onClose();
            return;
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (items.length > 0) {
                setActiveIndex((prev) => (prev + 1) % items.length);
            }
            return;
        }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (items.length > 0) {
                setActiveIndex((prev) => (prev - 1 + items.length) % items.length);
            }
            return;
        }
        if (e.key === 'Enter' && items[safeActiveIndex]) {
            e.preventDefault();
            selectItem(items[safeActiveIndex]);
        }
    };

    const actionItems = items.filter((item) => item.kind === 'action');
    const sessionItems = items.filter((item) => item.kind === 'session');
    const queueItems = items.filter((item) => item.kind === 'queue');
    const playlistItems = items.filter((item) => item.kind === 'playlist');

    const renderSection = (label: string, sectionItems: PaletteItem[]) => {
        if (sectionItems.length === 0) return null;
        return (
            <>
                <div className="command-palette-section">{label}</div>
                {sectionItems.map((item) => {
                    const globalIndex = items.indexOf(item);
                    return (
                        <button
                            key={item.key}
                            type="button"
                            role="option"
                            aria-selected={globalIndex === safeActiveIndex}
                            className={`command-palette-item ${globalIndex === safeActiveIndex ? 'active' : ''}`}
                            onMouseEnter={() => setActiveIndex(globalIndex)}
                            onClick={() => selectItem(item)}
                        >
                            <span className="command-palette-item-main">
                                <span className="command-palette-item-title">{item.title}</span>
                                {'subtitle' in item && item.subtitle && (
                                    <span className="command-palette-item-sub">{item.subtitle}</span>
                                )}
                            </span>
                            {'badge' in item && item.badge && (
                                <span className="command-palette-item-badge">{item.badge}</span>
                            )}
                        </button>
                    );
                })}
            </>
        );
    };

    return ReactDOM.createPortal(
        <div
            className="command-palette-backdrop"
            onClick={onClose}
            onKeyDown={handleKeyDown}
        >
            <div
                className="command-palette"
                role="dialog"
                aria-modal="true"
                aria-label={t('commandPaletteAria')}
                onClick={(e) => e.stopPropagation()}
            >
                <div className="command-palette-search">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                    </svg>
                    <input
                        ref={inputRef}
                        type="text"
                        className="command-palette-input"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setActiveIndex(0);
                        }}
                        placeholder={t('commandPalettePlaceholder')}
                    />
                </div>

                <div className="command-palette-list" role="listbox">
                    {items.length === 0 && (
                        <p className="command-palette-empty">{t('commandPaletteEmpty')}</p>
                    )}

                    {renderSection(t('commandPaletteActionsSection'), actionItems)}
                    {renderSection(t('commandPaletteSessionsSection'), sessionItems)}
                    {renderSection(t('commandPaletteQueueSection'), queueItems)}
                    {renderSection(t('commandPalettePlaylistsSection'), playlistItems)}
                </div>
            </div>
        </div>,
        document.body
    );
};

export default CommandPalette;
