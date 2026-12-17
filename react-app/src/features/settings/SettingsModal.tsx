import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom';
import {
    EARLY_TRANSITION_OPTIONS,
    type FocusBackdropStyle,
    type IncomingLinkAction,
    type LyricsFontSize,
    type PageBackdropMode,
} from '../../services/PreferencesService';
import { EDGE_STORE_URL } from '../../constants';
import { sessionService } from '../../services/SessionService';
import {
    dismissReviewPrompt,
    loadReviewPromptDismissed,
} from '../../services/ReviewPromptService';
import { usePreferences } from '../../hooks/usePreferences';
import { useI18n } from '../../hooks/useI18n';
import type { LanguagePreference } from '../../i18n';
import { OPEN_SETTINGS_EVENT, type SettingsTab } from './settingsModalEvents';
import './settings-modal.css';

const isFirefox = typeof navigator !== 'undefined' && navigator.userAgent.includes('Firefox');

interface ToggleRowProps {
    label: string;
    description: string;
    checked: boolean;
    onChange: (next: boolean) => void;
}

const ToggleRow: React.FC<ToggleRowProps> = ({ label, description, checked, onChange }) => (
    <div className="fmp-settings-row">
        <div className="fmp-settings-text">
            <span className="fmp-settings-label">{label}</span>
            <span className="fmp-settings-desc">{description}</span>
        </div>
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            className={`fmp-settings-switch ${checked ? 'on' : ''}`}
            onClick={() => onChange(!checked)}
        >
            <span className="fmp-settings-switch-thumb" />
        </button>
    </div>
);

const SettingsModal: React.FC = () => {
    const { preferences, update } = usePreferences();
    const { t } = useI18n();
    const [open, setOpen] = useState(false);
    const [activeTab, setActiveTab] = useState<SettingsTab>('ytm');
    const [shortcut, setShortcut] = useState<string | null>(null);
    const [reviewPromptDismissed, setReviewPromptDismissed] = useState(true);

    useEffect(() => {
        const handleOpen = (event: Event) => {
            const custom = event as CustomEvent<{ tab?: SettingsTab }>;
            if (custom.detail?.tab) {
                setActiveTab(custom.detail.tab);
            }
            setOpen(true);
            void sessionService.getFocusShortcut().then(setShortcut);
            if (!isFirefox) {
                void loadReviewPromptDismissed().then(setReviewPromptDismissed);
            }
        };

        window.addEventListener(OPEN_SETTINGS_EVENT, handleOpen);
        return () => window.removeEventListener(OPEN_SETTINGS_EVENT, handleOpen);
    }, []);

    const handleDismissReview = () => {
        setReviewPromptDismissed(true);
        void dismissReviewPrompt();
    };

    useEffect(() => {
        if (!open) return;

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                setOpen(false);
            }
        };

        document.addEventListener('keydown', handleKeyDown, true);
        return () => document.removeEventListener('keydown', handleKeyDown, true);
    }, [open]);

    if (!open) return null;

    const tabs: Array<{ id: SettingsTab; label: string; icon: React.ReactNode }> = [
        {
            id: 'ytm',
            label: t('optionsSectionYtm'),
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                </svg>
            ),
        },
        {
            id: 'focus',
            label: t('optionsSectionFocus'),
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 6h4V4H2v6h2V6zm14-2v2h4v4h2V4h-6zm2 14h-4v2h6v-6h-2v4zM4 14H2v6h6v-2H4v-4zm5-5h6v6H9V9z" />
                </svg>
            ),
        },
        {
            id: 'sessions',
            label: t('optionsSectionSessions'),
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 6H2v14a2 2 0 0 0 2 2h14v-2H4V6zm16-4H8a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm0 14H8V4h12v12z" />
                </svg>
            ),
        },
        {
            id: 'language',
            label: t('optionsSectionLanguage'),
            icon: (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M12.87 15.07l-2.54-2.51.03-.03A17.52 17.52 0 0 0 14.07 6H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" />
                </svg>
            ),
        },
    ];

    const activeTabTitle = tabs.find((item) => item.id === activeTab)?.label ?? t('settingsModalTitle');

    return ReactDOM.createPortal(
        <div
            className="fmp-settings-modal-backdrop"
            onClick={() => setOpen(false)}
        >
            <div
                className="fmp-settings-modal"
                role="dialog"
                aria-modal="true"
                aria-label={t('settingsModalTitle')}
                onClick={(e) => e.stopPropagation()}
            >
                <aside className="fmp-settings-sidebar">
                    <div className="fmp-settings-brand">
                        <h1 className="fmp-settings-brand-title">{t('settingsModalTitle')}</h1>
                        <p className="fmp-settings-brand-sub">Aura for YouTube Music</p>
                    </div>

                    <nav className="fmp-settings-nav" aria-label={t('settingsModalTitle')}>
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                className={`fmp-settings-nav-btn ${activeTab === tab.id ? 'active' : ''}`}
                                onClick={() => setActiveTab(tab.id)}
                            >
                                {tab.icon}
                                <span>{tab.label}</span>
                            </button>
                        ))}
                    </nav>

                    {!isFirefox && !reviewPromptDismissed && (
                        <div className="fmp-settings-review-card">
                            <div className="fmp-settings-review-head">
                                <span className="fmp-settings-review-title">
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                                    </svg>
                                    {t('reviewPromptTitle')}
                                </span>
                                <button
                                    type="button"
                                    className="fmp-settings-review-dismiss"
                                    aria-label={t('reviewPromptDismissAria')}
                                    onClick={handleDismissReview}
                                >
                                    ×
                                </button>
                            </div>
                            <p className="fmp-settings-review-desc">{t('reviewPromptDesc')}</p>
                            <a
                                className="fmp-settings-review-cta"
                                href={EDGE_STORE_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={handleDismissReview}
                            >
                                {t('reviewPromptAction')}
                            </a>
                        </div>
                    )}

                    <div className="fmp-settings-footer">{t('optionsFooter')}</div>
                </aside>

                <section className="fmp-settings-main">
                    <header className="fmp-settings-header">
                        <h2>{activeTabTitle}</h2>
                        <button
                            type="button"
                            className="fmp-settings-close"
                            aria-label={t('settingsCloseAria')}
                            onClick={() => setOpen(false)}
                        >
                            ×
                        </button>
                    </header>

                    <div className="fmp-settings-body">
                        {activeTab === 'ytm' && (
                            <>
                                <div className="fmp-settings-card">
                                    <div className="fmp-settings-row stacked">
                                        <div className="fmp-settings-text">
                                            <span className="fmp-settings-label">{t('optionsPageBackdropLabel')}</span>
                                            <span className="fmp-settings-desc">{t('optionsPageBackdropDesc')}</span>
                                        </div>
                                        <div className="fmp-settings-segmented">
                                            {([
                                                { id: 'off', label: t('pageBackdropOff') },
                                                { id: 'aurora', label: t('pageBackdropAurora') },
                                                { id: 'cover', label: t('pageBackdropCover') },
                                            ] as Array<{ id: PageBackdropMode; label: string }>).map((mode) => (
                                                <button
                                                    key={mode.id}
                                                    type="button"
                                                    className={`fmp-settings-seg-btn ${preferences.pageBackdrop === mode.id ? 'active' : ''}`}
                                                    onClick={() => update({ pageBackdrop: mode.id })}
                                                >
                                                    {mode.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <ToggleRow
                                        label={t('optionsFloatingPlayerLabel')}
                                        description={t('optionsFloatingPlayerDesc')}
                                        checked={preferences.floatingPlayerBar}
                                        onChange={(value) => update({ floatingPlayerBar: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsEnhancedCardsLabel')}
                                        description={t('optionsEnhancedCardsDesc')}
                                        checked={preferences.enhancedCards}
                                        onChange={(value) => update({ enhancedCards: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsScreenEffectsLabel')}
                                        description={t('optionsScreenEffectsDesc')}
                                        checked={preferences.screenEffects}
                                        onChange={(value) => update({ screenEffects: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsTintLabel')}
                                        description={t('optionsTintDesc')}
                                        checked={preferences.tintYouTubeMusic}
                                        onChange={(value) => update({ tintYouTubeMusic: value })}
                                    />
                                </div>

                                <div className="fmp-settings-card">
                                    <ToggleRow
                                        label={t('optionsCleanHomeLabel')}
                                        description={t('optionsCleanHomeDesc')}
                                        checked={preferences.cleanHome}
                                        onChange={(value) => update({ cleanHome: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsHidePodcastsLabel')}
                                        description={t('optionsHidePodcastsDesc')}
                                        checked={preferences.hidePodcasts}
                                        onChange={(value) => update({ hidePodcasts: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsCompactCategoriesLabel')}
                                        description={t('optionsCompactCategoriesDesc')}
                                        checked={preferences.compactCategories}
                                        onChange={(value) => update({ compactCategories: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsCollapseSidebarLabel')}
                                        description={t('optionsCollapseSidebarDesc')}
                                        checked={preferences.collapseSidebar}
                                        onChange={(value) => update({ collapseSidebar: value })}
                                    />
                                    <ToggleRow
                                        label={t('optionsQuickPlayNextLabel')}
                                        description={t('optionsQuickPlayNextDesc')}
                                        checked={preferences.quickPlayNext}
                                        onChange={(value) => update({ quickPlayNext: value })}
                                    />
                                </div>

                                <div className="fmp-settings-card">
                                    <div className="fmp-settings-row stacked">
                                        <div className="fmp-settings-text">
                                            <span className="fmp-settings-label">{t('optionsEarlyTransitionLabel')}</span>
                                            <span className="fmp-settings-desc">{t('optionsEarlyTransitionDesc')}</span>
                                        </div>
                                        <div className="fmp-settings-segmented">
                                            {EARLY_TRANSITION_OPTIONS.map((seconds) => (
                                                <button
                                                    key={seconds}
                                                    type="button"
                                                    className={`fmp-settings-seg-btn ${preferences.earlyTransitionSeconds === seconds ? 'active' : ''}`}
                                                    onClick={() => update({ earlyTransitionSeconds: seconds })}
                                                >
                                                    {seconds === 0
                                                        ? t('earlyTransitionOff')
                                                        : t('earlyTransitionSeconds', { seconds })}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}

                        {activeTab === 'focus' && (
                            <div className="fmp-settings-card">
                                <ToggleRow
                                    label={t('optionsAutoOpenLabel')}
                                    description={t('optionsAutoOpenDesc')}
                                    checked={preferences.autoOpenFocus}
                                    onChange={(value) => update({ autoOpenFocus: value })}
                                />

                                <div className="fmp-settings-row stacked">
                                    <div className="fmp-settings-text">
                                        <span className="fmp-settings-label">{t('optionsBackdropLabel')}</span>
                                        <span className="fmp-settings-desc">{t('optionsBackdropDesc')}</span>
                                    </div>
                                    <div className="fmp-settings-segmented">
                                        {([
                                            { id: 'mesh', label: t('backdropMesh') },
                                            { id: 'blur', label: t('backdropBlur') },
                                            { id: 'oled', label: t('backdropOled') },
                                        ] as Array<{ id: FocusBackdropStyle; label: string }>).map((style) => (
                                            <button
                                                key={style.id}
                                                type="button"
                                                className={`fmp-settings-seg-btn ${preferences.focusBackdropStyle === style.id ? 'active' : ''}`}
                                                onClick={() => update({ focusBackdropStyle: style.id })}
                                            >
                                                {style.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <ToggleRow
                                    label={t('optionsShowClockLabel')}
                                    description={t('optionsShowClockDesc')}
                                    checked={preferences.showClock}
                                    onChange={(value) => update({ showClock: value })}
                                />

                                <div className="fmp-settings-row stacked">
                                    <div className="fmp-settings-text">
                                        <span className="fmp-settings-label">{t('optionsLyricsSizeLabel')}</span>
                                        <span className="fmp-settings-desc">{t('optionsLyricsSizeDesc')}</span>
                                    </div>
                                    <div className="fmp-settings-segmented">
                                        {([
                                            { id: 'sm', label: t('optionsLyricsSizeSm') },
                                            { id: 'md', label: t('optionsLyricsSizeMd') },
                                            { id: 'lg', label: t('optionsLyricsSizeLg') },
                                        ] as Array<{ id: LyricsFontSize; label: string }>).map((size) => (
                                            <button
                                                key={size.id}
                                                type="button"
                                                className={`fmp-settings-seg-btn ${preferences.lyricsFontSize === size.id ? 'active' : ''}`}
                                                onClick={() => update({ lyricsFontSize: size.id })}
                                            >
                                                {size.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="fmp-settings-row">
                                    <div className="fmp-settings-text">
                                        <span className="fmp-settings-label">{t('optionsShortcutLabel')}</span>
                                        <span className="fmp-settings-desc">{t('optionsShortcutDesc')}</span>
                                    </div>
                                    <div className="fmp-settings-shortcut">
                                        <kbd>{shortcut === null ? '…' : shortcut || t('optionsShortcutNone')}</kbd>
                                        {!isFirefox && (
                                            <button
                                                type="button"
                                                className="fmp-settings-link-btn"
                                                onClick={() => sessionService.openShortcutsPage()}
                                            >
                                                {t('optionsShortcutChange')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {isFirefox && (
                                    <p className="fmp-settings-hint">{t('optionsFirefoxShortcutHint')}</p>
                                )}
                            </div>
                        )}

                        {activeTab === 'sessions' && (
                            <div className="fmp-settings-card">
                                <ToggleRow
                                    label={t('optionsReopenLabel')}
                                    description={t('optionsReopenDesc')}
                                    checked={preferences.reopenOnStartup}
                                    onChange={(value) => update({ reopenOnStartup: value })}
                                />

                                <div className="fmp-settings-row">
                                    <div className="fmp-settings-text">
                                        <label className="fmp-settings-label" htmlFor="fmp-modal-incoming-link">
                                            {t('optionsIncomingLinkLabel')}
                                        </label>
                                        <span className="fmp-settings-desc">{t('optionsIncomingLinkDesc')}</span>
                                    </div>
                                    <select
                                        id="fmp-modal-incoming-link"
                                        className="fmp-settings-select"
                                        value={preferences.incomingLinkAction}
                                        onChange={(e) => update({ incomingLinkAction: e.target.value as IncomingLinkAction })}
                                    >
                                        <option value="ask">{t('optionsIncomingAsk')}</option>
                                        <option value="queue">{t('optionsIncomingQueue')}</option>
                                        <option value="new">{t('optionsIncomingNew')}</option>
                                        <option value="replace">{t('optionsIncomingReplace')}</option>
                                    </select>
                                </div>
                            </div>
                        )}

                        {activeTab === 'language' && (
                            <div className="fmp-settings-card">
                                <div className="fmp-settings-row stacked">
                                    <div className="fmp-settings-text">
                                        <span className="fmp-settings-label">{t('optionsLanguageLabel')}</span>
                                        <span className="fmp-settings-desc">{t('optionsLanguageDesc')}</span>
                                    </div>
                                    <div className="fmp-settings-segmented">
                                        {([
                                            { id: 'auto', label: t('optionsLanguageAuto') },
                                            { id: 'en', label: t('optionsLanguageEn') },
                                            { id: 'pt-BR', label: t('optionsLanguagePtBR') },
                                        ] as Array<{ id: LanguagePreference; label: string }>).map((lang) => (
                                            <button
                                                key={lang.id}
                                                type="button"
                                                className={`fmp-settings-seg-btn ${preferences.language === lang.id ? 'active' : ''}`}
                                                onClick={() => update({ language: lang.id })}
                                            >
                                                {lang.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>,
        document.body
    );
};

export default SettingsModal;
