import React, { useEffect, useMemo, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { watchDom } from '../../services/DomWatcher';
import {
    filterVisibleCategories,
    getCategoryKey,
    loadHiddenCategories,
    onHiddenCategoriesChange,
    saveHiddenCategories,
    toggleHiddenCategory,
} from '../../services/CategoryPreferencesService';
import { useI18n } from '../../hooks/useI18n';
import './ytm-enhancements.css';

const HOST_ID = 'fmp-category-picker-host';
const PROXIED_CLASS = 'fmp-native-chips-proxied';

interface DynamicCategory {
    key: string;
    label: string;
    selected: boolean;
}

interface CategoryPickerBarProps {
    enabled: boolean;
}

const isHomeRoute = (): boolean => {
    const pathname = window.location.pathname;
    return pathname === '' || pathname === '/';
};

const findHomeChipBar = (): HTMLElement | null => {
    if (!isHomeRoute()) return null;

    const candidates = Array.from(
        document.querySelectorAll<HTMLElement>(
            'ytmusic-browse-response:not([hidden]) ytmusic-section-list-renderer > #header ytmusic-chip-cloud-renderer, ytmusic-section-list-renderer > #header ytmusic-chip-cloud-renderer'
        )
    );

    for (const bar of candidates) {
        if (bar.closest('[hidden]') || bar.closest('ytmusic-tabbed-search-results-renderer')) continue;
        const hasChips = bar.querySelector('ytmusic-chip-cloud-chip-renderer');
        if (hasChips) return bar;
    }

    return null;
};

const extractChipLabel = (chip: Element): string => {
    const raw =
        chip.querySelector('yt-formatted-string, a')?.textContent ??
        chip.textContent ??
        '';
    return raw.replace(/\s+/g, ' ').trim();
};

const isChipSelected = (chip: Element): boolean => {
    const anchor = chip.querySelector('a');
    return (
        chip.hasAttribute('is-selected') ||
        chip.getAttribute('aria-selected') === 'true' ||
        anchor?.getAttribute('aria-selected') === 'true' ||
        anchor?.getAttribute('aria-pressed') === 'true'
    );
};

const readCategories = (chipBar: Element): DynamicCategory[] => {
    const chips = Array.from(chipBar.querySelectorAll('ytmusic-chip-cloud-chip-renderer'));
    const seen = new Set<string>();
    const items: DynamicCategory[] = [];

    for (const chip of chips) {
        const label = extractChipLabel(chip);
        const key = getCategoryKey(label);
        if (!label || !key || seen.has(key)) continue;
        seen.add(key);
        items.push({
            key,
            label,
            selected: isChipSelected(chip),
        });
    }

    return items;
};

const cleanupNativeChipBars = () => {
    document
        .querySelectorAll<HTMLElement>(`ytmusic-chip-cloud-renderer.${PROXIED_CLASS}`)
        .forEach((bar) => bar.classList.remove(PROXIED_CLASS));
    document.getElementById(HOST_ID)?.remove();
};

const CategoryPickerBar: React.FC<CategoryPickerBarProps> = ({ enabled }) => {
    const { t } = useI18n();
    const [target, setTarget] = useState<HTMLElement | null>(null);
    const [categories, setCategories] = useState<DynamicCategory[]>([]);
    const [hiddenKeys, setHiddenKeys] = useState<string[]>([]);
    const [open, setOpen] = useState(false);
    const [configuring, setConfiguring] = useState(false);
    const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

    const chipBarRef = useRef<HTMLElement | null>(null);
    const signatureRef = useRef('');
    const buttonRef = useRef<HTMLButtonElement>(null);
    const popoverRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let active = true;
        loadHiddenCategories().then((loaded) => {
            if (active) setHiddenKeys(loaded);
        });
        const unsubscribe = onHiddenCategoriesChange((updated) => {
            setHiddenKeys(updated);
        });
        return () => {
            active = false;
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        if (!enabled) {
            cleanupNativeChipBars();
            chipBarRef.current = null;
            signatureRef.current = '';
            return;
        }

        let barObserver: MutationObserver | null = null;
        let observedBar: HTMLElement | null = null;

        const updateCategoriesFromBar = (bar: HTMLElement) => {
            const next = readCategories(bar);
            const nextSig = next.map((item) => `${item.key}:${item.label}:${item.selected ? '1' : '0'}`).join('|');
            if (nextSig !== signatureRef.current) {
                signatureRef.current = nextSig;
                setCategories(next);
            }
        };

        const syncDom = () => {
            const bar = findHomeChipBar();
            const parent = bar?.parentElement ?? null;
            if (!bar || !parent) {
                cleanupNativeChipBars();
                chipBarRef.current = null;
                observedBar = null;
                barObserver?.disconnect();
                barObserver = null;
                if (signatureRef.current !== '') {
                    signatureRef.current = '';
                    setCategories([]);
                }
                setTarget(null);
                return;
            }

            chipBarRef.current = bar;
            bar.classList.add(PROXIED_CLASS);

            if (observedBar !== bar) {
                barObserver?.disconnect();
                observedBar = bar;
                barObserver = new MutationObserver(() => {
                    if (chipBarRef.current === bar && bar.isConnected) {
                        updateCategoriesFromBar(bar);
                    }
                });
                barObserver.observe(bar, {
                    childList: true,
                    subtree: true,
                    attributes: true,
                    attributeFilter: ['is-selected', 'aria-selected', 'aria-pressed', 'class'],
                });
            }

            updateCategoriesFromBar(bar);

            const existing = document.getElementById(HOST_ID);
            if (existing?.isConnected && existing.parentElement === parent) {
                setTarget((prev) => (prev === existing ? prev : existing));
                return;
            }

            existing?.remove();
            const host = document.createElement('div');
            host.id = HOST_ID;
            host.className = 'fmp-category-picker-host';
            if (bar.parentElement === parent) {
                parent.insertBefore(host, bar);
            } else {
                parent.prepend(host);
            }
            setTarget(host);
        };

        const unwatch = watchDom(syncDom);

        return () => {
            unwatch();
            barObserver?.disconnect();
            cleanupNativeChipBars();
            chipBarRef.current = null;
            signatureRef.current = '';
        };
    }, [enabled]);

    useEffect(() => {
        if (!open) return;

        const handlePointerDown = (event: MouseEvent) => {
            const node = event.target as Node;
            if (!popoverRef.current?.contains(node) && !buttonRef.current?.contains(node)) {
                setOpen(false);
                setConfiguring(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                setOpen(false);
                setConfiguring(false);
            }
        };

        const handleResize = () => {
            setOpen(false);
            setConfiguring(false);
        };

        document.addEventListener('mousedown', handlePointerDown, true);
        document.addEventListener('keydown', handleKeyDown, true);
        window.addEventListener('resize', handleResize);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown, true);
            document.removeEventListener('keydown', handleKeyDown, true);
            window.removeEventListener('resize', handleResize);
        };
    }, [open]);

    const hiddenSet = useMemo(() => new Set(hiddenKeys), [hiddenKeys]);
    const visibleCategories = useMemo(
        () => filterVisibleCategories(categories, hiddenSet),
        [categories, hiddenSet]
    );
    const activeCategory = useMemo(
        () => categories.find((item) => item.selected) ?? null,
        [categories]
    );

    if (!enabled || !target || categories.length === 0) {
        return null;
    }

    const toggleOpen = () => {
        if (!open) {
            const rect = buttonRef.current?.getBoundingClientRect();
            if (rect) {
                setPosition({
                    top: Math.min(window.innerHeight - 140, Math.round(rect.bottom + 8)),
                    left: Math.max(12, Math.min(window.innerWidth - 320, Math.round(rect.left))),
                });
            }
            setConfiguring(false);
        }
        setOpen((prev) => !prev);
    };

    const triggerCategory = (key: string) => {
        const bar = chipBarRef.current;
        if (!bar) return;

        const chips = Array.from(bar.querySelectorAll('ytmusic-chip-cloud-chip-renderer'));
        const match = chips.find((chip) => getCategoryKey(extractChipLabel(chip)) === key);
        if (!match) return;

        const clickable = match.querySelector<HTMLElement>('a') ?? (match as HTMLElement);
        clickable.click();
        setOpen(false);
        setConfiguring(false);

        const refreshSelection = () => {
            if (!chipBarRef.current?.isConnected) return;
            const next = readCategories(chipBarRef.current);
            const nextSig = next.map((item) => `${item.key}:${item.label}:${item.selected ? '1' : '0'}`).join('|');
            if (nextSig !== signatureRef.current) {
                signatureRef.current = nextSig;
                setCategories(next);
            }
        };

        window.setTimeout(refreshSelection, 120);
        window.setTimeout(refreshSelection, 450);
    };

    const handleToggleHidden = (key: string) => {
        const next = toggleHiddenCategory(hiddenKeys, key);
        setHiddenKeys(next);
        void saveHiddenCategories(next);
    };

    const handleResetHidden = () => {
        setHiddenKeys([]);
        void saveHiddenCategories([]);
    };

    const barUi = ReactDOM.createPortal(
        <div className="fmp-category-bar">
            <button
                ref={buttonRef}
                type="button"
                className={`fmp-category-trigger ${open || activeCategory ? 'active' : ''}`}
                aria-label={t('categoriesButtonAria')}
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={toggleOpen}
            >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                    <path d="M4 8h4V4H4v4zm6 12h4v-4h-4v4zm-6 0h4v-4H4v4zm0-6h4v-4H4v4zm6 0h4v-4h-4v4zm6-10v4h4V4h-4zm-6 4h4V4h-4v4zm6 6h4v-4h-4v4zm0 6h4v-4h-4v4z" />
                </svg>
                <span>{t('categoriesButton')}</span>
                <svg
                    className={`fmp-category-chevron ${open ? 'open' : ''}`}
                    viewBox="0 0 24 24"
                    width="16"
                    height="16"
                    fill="currentColor"
                    aria-hidden="true"
                >
                    <path d="M7 10l5 5 5-5z" />
                </svg>
            </button>

            {activeCategory && (
                <button
                    type="button"
                    className="fmp-category-active-pill"
                    title={t('categoriesClearActiveAria')}
                    aria-label={`${activeCategory.label} — ${t('categoriesClearActiveAria')}`}
                    onClick={() => triggerCategory(activeCategory.key)}
                >
                    <span>{activeCategory.label}</span>
                    <span className="fmp-category-active-close" aria-hidden="true">×</span>
                </button>
            )}
        </div>,
        target
    );

    const popover =
        open && position
            ? ReactDOM.createPortal(
                  <div
                      ref={popoverRef}
                      className="fmp-category-popover"
                      role="menu"
                      aria-label={t('categoriesButtonAria')}
                      style={{ top: position.top, left: position.left }}
                  >
                      <div className="fmp-category-popover-header">
                          <span className="fmp-category-popover-title">{t('categoriesButton')}</span>
                          <button
                              type="button"
                              className={`fmp-category-manage-btn ${configuring ? 'active' : ''}`}
                              onClick={() => setConfiguring((prev) => !prev)}
                          >
                              {configuring ? t('categoriesDone') : t('categoriesManage')}
                          </button>
                      </div>

                      {!configuring ? (
                          visibleCategories.length > 0 ? (
                              <div className="fmp-category-chips-grid">
                                  {visibleCategories.map((category) => (
                                      <button
                                          key={category.key}
                                          type="button"
                                          role="menuitemradio"
                                          aria-checked={category.selected}
                                          className={`fmp-category-chip-btn ${category.selected ? 'active' : ''}`}
                                          onClick={() => triggerCategory(category.key)}
                                      >
                                          <span>{category.label}</span>
                                      </button>
                                  ))}
                              </div>
                          ) : (
                              <div className="fmp-category-empty">
                                  <span>{t('categoriesAllHidden')}</span>
                                  <div className="fmp-category-empty-actions">
                                      <button
                                          type="button"
                                          className="fmp-category-reset-btn"
                                          onClick={handleResetHidden}
                                      >
                                          {t('categoriesShowAll')}
                                      </button>
                                      <button
                                          type="button"
                                          className="fmp-category-manage-btn"
                                          onClick={() => setConfiguring(true)}
                                      >
                                          {t('categoriesManage')}
                                      </button>
                                  </div>
                              </div>
                          )
                      ) : (
                          <>
                              <p className="fmp-category-config-hint">{t('categoriesConfigureHint')}</p>
                              <div className="fmp-category-config-list">
                                  {categories.map((category) => {
                                      const visible = !hiddenSet.has(category.key);
                                      return (
                                          <button
                                              key={category.key}
                                              type="button"
                                              role="menuitemcheckbox"
                                              aria-checked={visible}
                                              className="fmp-hs-toggle-row"
                                              onClick={() => handleToggleHidden(category.key)}
                                          >
                                              <span>{category.label}</span>
                                              <span className={`fmp-hs-pill ${visible ? 'on' : ''}`} aria-hidden="true">
                                                  <span className="fmp-hs-pill-knob" />
                                              </span>
                                          </button>
                                      );
                                  })}
                              </div>
                              {hiddenKeys.length > 0 && (
                                  <button
                                      type="button"
                                      className="fmp-category-reset-btn"
                                      onClick={handleResetHidden}
                                  >
                                      {t('categoriesShowAll')}
                                  </button>
                              )}
                          </>
                      )}
                  </div>,
                  document.body
              )
            : null;

    return (
        <>
            {barUi}
            {popover}
        </>
    );
};

export default CategoryPickerBar;
