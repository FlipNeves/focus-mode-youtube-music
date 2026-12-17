import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { watchDom } from '../../services/DomWatcher';
import {
    EARLY_TRANSITION_OPTIONS,
    type PageBackdropMode,
} from '../../services/PreferencesService';
import { openSettingsModal } from '../settings/settingsModalEvents';
import { usePreferences } from '../../hooks/usePreferences';
import { useI18n } from '../../hooks/useI18n';
import { ensureHeaderToolsDock } from './headerDock';

const CONTAINER_ID = 'fmp-header-settings-container';

const HeaderSettingsMenu: React.FC = () => {
    const { preferences, update } = usePreferences();
    const { t } = useI18n();
    const [target, setTarget] = useState<HTMLElement | null>(null);
    const [open, setOpen] = useState(false);
    const [position, setPosition] = useState<{ top: number; right: number } | null>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const ensureContainer = () => {
            const dock = ensureHeaderToolsDock();
            if (!dock) return;

            const existing = document.getElementById(CONTAINER_ID);
            if (existing?.isConnected && existing.parentElement === dock) {
                setTarget((prev) => (prev === existing ? prev : existing));
                return;
            }
            existing?.remove();

            const container = document.createElement('div');
            container.id = CONTAINER_ID;
            container.className = 'fmp-header-settings-container';
            dock.appendChild(container);
            setTarget(container);
        };

        return watchDom(ensureContainer);
    }, []);

    useEffect(() => {
        const closeOnFocus = () => setOpen(false);
        window.addEventListener('fmp:focus-opened', closeOnFocus);
        return () => window.removeEventListener('fmp:focus-opened', closeOnFocus);
    }, []);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            const node = event.target as Node;
            if (!popoverRef.current?.contains(node) && !buttonRef.current?.contains(node)) {
                setOpen(false);
            }
        };
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
            }
        };

        document.addEventListener('mousedown', handlePointerDown, true);
        document.addEventListener('keydown', handleKeyDown, true);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
        };
    }, [open]);

    if (!target) return null;

    const toggleOpen = () => {
        if (!open) {
            const rect = buttonRef.current?.getBoundingClientRect();
            if (rect) {
                setPosition({
                    top: Math.round(rect.bottom + 10),
                    right: Math.max(12, Math.round(window.innerWidth - rect.right)),
                });
            }
        }
        setOpen((prev) => !prev);
    };

    const tools = ReactDOM.createPortal(
        <>
            <button
                type="button"
                className="browser-nav-btn fmp-header-tool-btn fmp-header-search-btn"
                title={t('headerQuickJumpTitle')}
                aria-label={t('headerQuickJumpAria')}
                onClick={() => window.dispatchEvent(new CustomEvent('fmp:open-palette'))}
            >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                </svg>
            </button>
            <button
                ref={buttonRef}
                type="button"
                className={`browser-nav-btn fmp-header-tool-btn fmp-header-settings-btn ${open ? 'active' : ''}`}
                title={t('headerSettingsTitle')}
                aria-label={t('headerSettingsAria')}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggleOpen}
            >
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
                    <path d="M3 17v2h6v-2H3zM3 5v2h10V5H3zm10 16v-2h8v-2h-8v-2h-2v6h2zM7 9v2H3v2h4v2h2V9H7zm14 4v-2H11v2h10zm-6-4h2V7h4V5h-4V3h-2v6z" />
                </svg>
            </button>
        </>,
        target
    );

    const toggles: Array<{
        key: string;
        label: string;
        checked: boolean;
        onToggle: (next: boolean) => void;
    }> = [
        {
            key: 'floatingPlayerBar',
            label: t('headerToggleFloatingDock'),
            checked: preferences.floatingPlayerBar,
            onToggle: (next) => update({ floatingPlayerBar: next }),
        },
        {
            key: 'enhancedCards',
            label: t('headerToggleCards'),
            checked: preferences.enhancedCards,
            onToggle: (next) => update({ enhancedCards: next }),
        },
        {
            key: 'screenEffects',
            label: t('headerToggleEffects'),
            checked: preferences.screenEffects,
            onToggle: (next) => update({ screenEffects: next }),
        },
        {
            key: 'cleanHome',
            label: t('headerToggleCleanHome'),
            checked: preferences.cleanHome,
            onToggle: (next) => update({ cleanHome: next }),
        },
        {
            key: 'hidePodcasts',
            label: t('headerTogglePodcasts'),
            checked: preferences.hidePodcasts,
            onToggle: (next) => update({ hidePodcasts: next }),
        },
        {
            key: 'compactCategories',
            label: t('headerToggleCompactCategories'),
            checked: preferences.compactCategories,
            onToggle: (next) => update({ compactCategories: next }),
        },
        {
            key: 'collapseSidebar',
            label: t('headerToggleCollapseSidebar'),
            checked: preferences.collapseSidebar,
            onToggle: (next) => update({ collapseSidebar: next }),
        },
    ];

    const popover =
        open && position
            ? ReactDOM.createPortal(
                  <div
                      ref={popoverRef}
                      className="fmp-header-settings-popover"
                      role="menu"
                      aria-label={t('headerSettingsAria')}
                      style={{ top: position.top, right: position.right }}
                  >
                      <div className="fmp-hs-header">
                          <span>{t('headerSettingsTitle')}</span>
                      </div>

                      <div className="fmp-hs-group">
                          <span className="fmp-hs-label">{t('headerBackdropLabel')}</span>
                          <div className="fmp-hs-segmented">
                              {([
                                  { id: 'aurora', label: t('backdropMesh') },
                                  { id: 'cover', label: t('backdropBlur') },
                                  { id: 'off', label: 'Off' },
                              ] as Array<{ id: PageBackdropMode; label: string }>).map((mode) => (
                                  <button
                                      key={mode.id}
                                      type="button"
                                      className={`fmp-hs-seg-btn ${preferences.pageBackdrop === mode.id ? 'active' : ''}`}
                                      onClick={() => update({ pageBackdrop: mode.id })}
                                  >
                                      {mode.label}
                                  </button>
                              ))}
                          </div>
                      </div>

                      <div className="fmp-hs-group">
                          <span className="fmp-hs-label">{t('headerEarlyTransitionLabel')}</span>
                          <div className="fmp-hs-chips">
                              {EARLY_TRANSITION_OPTIONS.map((seconds) => (
                                  <button
                                      key={seconds}
                                      type="button"
                                      className={`fmp-hs-seg-btn ${preferences.earlyTransitionSeconds === seconds ? 'active' : ''}`}
                                      onClick={() => update({ earlyTransitionSeconds: seconds })}
                                  >
                                      {seconds === 0
                                          ? t('earlyTransitionOff')
                                          : t('earlyTransitionSeconds', { seconds })}
                                  </button>
                              ))}
                          </div>
                      </div>

                      <div className="fmp-hs-divider" />

                      <div className="fmp-hs-toggles">
                          {toggles.map((item) => (
                              <button
                                  key={item.key}
                                  type="button"
                                  role="menuitemcheckbox"
                                  aria-checked={item.checked}
                                  className="fmp-hs-toggle-row"
                                  onClick={() => item.onToggle(!item.checked)}
                              >
                                  <span>{item.label}</span>
                                  <span className={`fmp-hs-pill ${item.checked ? 'on' : ''}`} aria-hidden="true">
                                      <span className="fmp-hs-pill-knob" />
                                  </span>
                              </button>
                          ))}
                      </div>

                      <div className="fmp-hs-divider" />

                      <button
                          type="button"
                          role="menuitem"
                          className="fmp-hs-action-row"
                          onClick={() => {
                              setOpen(false);
                              window.dispatchEvent(new CustomEvent('fmp:open-palette'));
                          }}
                      >
                          <span>{t('headerQuickJumpTitle')}</span>
                      </button>

                      <button
                          type="button"
                          role="menuitem"
                          className="fmp-hs-action-row accent"
                          onClick={() => {
                              setOpen(false);
                              window.dispatchEvent(new CustomEvent('fmp:toggle-focus'));
                          }}
                      >
                          <span>{t('headerOpenFocusMode')}</span>
                          <kbd>Alt+Shift+F</kbd>
                      </button>

                      <button
                          type="button"
                          role="menuitem"
                          className="fmp-hs-action-row"
                          onClick={() => {
                              setOpen(false);
                              openSettingsModal('ytm');
                          }}
                      >
                          <span>{t('quickSettingsAllOptions')}</span>
                      </button>
                  </div>,
                  document.body
              )
            : null;

    return (
        <>
            {tools}
            {popover}
        </>
    );
};

export default HeaderSettingsMenu;
