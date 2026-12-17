import { useEffect, useState } from 'react';
import { EDGE_STORE_URL } from '../constants';
import {
    DEFAULT_PREFERENCES,
    EARLY_TRANSITION_OPTIONS,
    loadPreferences,
    onPreferencesChange,
    savePreferences,
    type FocusBackdropStyle,
    type IncomingLinkAction,
    type LyricsFontSize,
    type PageBackdropMode,
    type Preferences,
} from '../services/PreferencesService';
import {
    resolveLocale,
    setActiveLocale,
    translate,
    type LanguagePreference,
    type Locale,
    type MessageKey,
} from '../i18n';

const applyDocumentLocale = (locale: Locale) => {
    document.documentElement.setAttribute('lang', locale);
    document.title = translate(locale, 'optionsPageTitle');
};

const FOCUS_COMMAND = 'toggle-focus-mode';
const isFirefox = navigator.userAgent.includes('Firefox');

interface ToggleProps {
    label: string;
    description: string;
    checked: boolean;
    onChange: (value: boolean) => void;
}

const Toggle = ({ label, description, checked, onChange }: ToggleProps) => (
    <div className="option-row">
        <div className="option-text">
            <span className="option-label">{label}</span>
            <span className="option-description">{description}</span>
        </div>
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            className={`switch ${checked ? 'on' : ''}`}
            onClick={() => onChange(!checked)}
        >
            <span className="switch-thumb" />
        </button>
    </div>
);

/** Atalho configurado hoje (o usuário pode trocar na página do navegador) */
const useFocusShortcut = () => {
    const [shortcut, setShortcut] = useState<string | null>(null);

    useEffect(() => {
        chrome.commands?.getAll((commands) => {
            const command = commands.find((c) => c.name === FOCUS_COMMAND);
            setShortcut(command?.shortcut || '');
        });
    }, []);

    return shortcut;
};

const OptionsPage = () => {
    const [preferences, setPreferences] = useState<Preferences>(DEFAULT_PREFERENCES);
    const [loaded, setLoaded] = useState(false);
    const shortcut = useFocusShortcut();

    const locale = resolveLocale(preferences.language);
    const t = (key: MessageKey, params?: Record<string, string | number>) =>
        translate(locale, key, params);

    useEffect(() => {
        loadPreferences().then((stored) => {
            setActiveLocale(stored.language);
            setPreferences(stored);
            setLoaded(true);
        });
        return onPreferencesChange(setPreferences);
    }, []);

    useEffect(() => {
        applyDocumentLocale(locale);
    }, [locale]);

    const update = (patch: Partial<Preferences>) => {
        if (patch.language !== undefined) {
            setActiveLocale(patch.language);
        }
        setPreferences((current) => ({ ...current, ...patch }));
        void savePreferences(patch);
    };

    const openShortcutSettings = () => {
        chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
    };

    return (
        <main className={`options ${loaded ? 'loaded' : ''}`}>
            <header className="options-header">
                <img className="options-logo" src="icon48.png" srcSet="icon48.png 1x, icon96.png 2x" alt="" />
                <div>
                    <h1>Aura for YouTube Music</h1>
                    <p>{t('optionsSubtitle')}</p>
                </div>
            </header>

            <section className="options-section">
                <h2>{t('optionsSectionYtm')}</h2>
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-page-backdrop-select">
                            {t('optionsPageBackdropLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsPageBackdropDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-page-backdrop-select"
                        className="options-select"
                        value={preferences.pageBackdrop}
                        onChange={(e) => update({ pageBackdrop: e.target.value as PageBackdropMode })}
                    >
                        <option value="off">{t('pageBackdropOff')}</option>
                        <option value="aurora">{t('pageBackdropAurora')}</option>
                        <option value="cover">{t('pageBackdropCover')}</option>
                    </select>
                </div>
                <Toggle
                    label={t('optionsFloatingPlayerLabel')}
                    description={t('optionsFloatingPlayerDesc')}
                    checked={preferences.floatingPlayerBar}
                    onChange={(value) => update({ floatingPlayerBar: value })}
                />
                <Toggle
                    label={t('optionsEnhancedCardsLabel')}
                    description={t('optionsEnhancedCardsDesc')}
                    checked={preferences.enhancedCards}
                    onChange={(value) => update({ enhancedCards: value })}
                />
                <Toggle
                    label={t('optionsScreenEffectsLabel')}
                    description={t('optionsScreenEffectsDesc')}
                    checked={preferences.screenEffects}
                    onChange={(value) => update({ screenEffects: value })}
                />
                <Toggle
                    label={t('optionsCleanHomeLabel')}
                    description={t('optionsCleanHomeDesc')}
                    checked={preferences.cleanHome}
                    onChange={(value) => update({ cleanHome: value })}
                />
                <Toggle
                    label={t('optionsHidePodcastsLabel')}
                    description={t('optionsHidePodcastsDesc')}
                    checked={preferences.hidePodcasts}
                    onChange={(value) => update({ hidePodcasts: value })}
                />
                <Toggle
                    label={t('optionsCompactCategoriesLabel')}
                    description={t('optionsCompactCategoriesDesc')}
                    checked={preferences.compactCategories}
                    onChange={(value) => update({ compactCategories: value })}
                />
                <Toggle
                    label={t('optionsTintLabel')}
                    description={t('optionsTintDesc')}
                    checked={preferences.tintYouTubeMusic}
                    onChange={(value) => update({ tintYouTubeMusic: value })}
                />
                <Toggle
                    label={t('optionsCollapseSidebarLabel')}
                    description={t('optionsCollapseSidebarDesc')}
                    checked={preferences.collapseSidebar}
                    onChange={(value) => update({ collapseSidebar: value })}
                />
                <Toggle
                    label={t('optionsQuickPlayNextLabel')}
                    description={t('optionsQuickPlayNextDesc')}
                    checked={preferences.quickPlayNext}
                    onChange={(value) => update({ quickPlayNext: value })}
                />
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-early-transition-select">
                            {t('optionsEarlyTransitionLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsEarlyTransitionDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-early-transition-select"
                        className="options-select"
                        value={preferences.earlyTransitionSeconds}
                        onChange={(e) => update({ earlyTransitionSeconds: Number(e.target.value) })}
                    >
                        {EARLY_TRANSITION_OPTIONS.map((seconds) => (
                            <option key={seconds} value={seconds}>
                                {seconds === 0
                                    ? t('earlyTransitionOff')
                                    : t('earlyTransitionSeconds', { seconds })}
                            </option>
                        ))}
                    </select>
                </div>
            </section>

            <section className="options-section">
                <h2>{t('optionsSectionFocus')}</h2>
                <Toggle
                    label={t('optionsAutoOpenLabel')}
                    description={t('optionsAutoOpenDesc')}
                    checked={preferences.autoOpenFocus}
                    onChange={(value) => update({ autoOpenFocus: value })}
                />
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-backdrop-select">
                            {t('optionsBackdropLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsBackdropDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-backdrop-select"
                        className="options-select"
                        value={preferences.focusBackdropStyle}
                        onChange={(e) => update({ focusBackdropStyle: e.target.value as FocusBackdropStyle })}
                    >
                        <option value="mesh">{t('backdropMesh')}</option>
                        <option value="blur">{t('backdropBlur')}</option>
                        <option value="oled">{t('backdropOled')}</option>
                    </select>
                </div>
                <Toggle
                    label={t('optionsShowClockLabel')}
                    description={t('optionsShowClockDesc')}
                    checked={preferences.showClock}
                    onChange={(value) => update({ showClock: value })}
                />
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-lyrics-size-select">
                            {t('optionsLyricsSizeLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsLyricsSizeDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-lyrics-size-select"
                        className="options-select"
                        value={preferences.lyricsFontSize}
                        onChange={(e) => update({ lyricsFontSize: e.target.value as LyricsFontSize })}
                    >
                        <option value="sm">{t('optionsLyricsSizeSm')}</option>
                        <option value="md">{t('optionsLyricsSizeMd')}</option>
                        <option value="lg">{t('optionsLyricsSizeLg')}</option>
                    </select>
                </div>
                <div className="option-row">
                    <div className="option-text">
                        <span className="option-label">{t('optionsShortcutLabel')}</span>
                        <span className="option-description">
                            {t('optionsShortcutDesc')}
                        </span>
                    </div>
                    <div className="shortcut">
                        <kbd>{shortcut === null ? '…' : shortcut || t('optionsShortcutNone')}</kbd>
                        {!isFirefox && (
                            <button type="button" className="link-button" onClick={openShortcutSettings}>
                                {t('optionsShortcutChange')}
                            </button>
                        )}
                    </div>
                </div>
                {isFirefox && (
                    <p className="options-hint">
                        {t('optionsFirefoxShortcutHint')}
                    </p>
                )}
            </section>

            <section className="options-section">
                <h2>{t('optionsSectionSessions')}</h2>
                <Toggle
                    label={t('optionsReopenLabel')}
                    description={t('optionsReopenDesc')}
                    checked={preferences.reopenOnStartup}
                    onChange={(value) => update({ reopenOnStartup: value })}
                />
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-incoming-link-select">
                            {t('optionsIncomingLinkLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsIncomingLinkDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-incoming-link-select"
                        className="options-select"
                        value={preferences.incomingLinkAction}
                        onChange={(e) => update({ incomingLinkAction: e.target.value as IncomingLinkAction })}
                    >
                        <option value="ask">{t('optionsIncomingAsk')}</option>
                        <option value="queue">{t('optionsIncomingQueue')}</option>
                        <option value="new">{t('optionsIncomingNew')}</option>
                        <option value="replace">{t('optionsIncomingReplace')}</option>
                    </select>
                </div>
            </section>

            <section className="options-section">
                <h2>{t('optionsSectionLanguage')}</h2>
                <div className="option-row">
                    <div className="option-text">
                        <label className="option-label" htmlFor="fmp-language-select">
                            {t('optionsLanguageLabel')}
                        </label>
                        <span className="option-description">
                            {t('optionsLanguageDesc')}
                        </span>
                    </div>
                    <select
                        id="fmp-language-select"
                        className="options-select"
                        value={preferences.language}
                        onChange={(e) => update({ language: e.target.value as LanguagePreference })}
                    >
                        <option value="auto">{t('optionsLanguageAuto')}</option>
                        <option value="en">{t('optionsLanguageEn')}</option>
                        <option value="pt-BR">{t('optionsLanguagePtBR')}</option>
                    </select>
                </div>
            </section>

            <footer className="options-footer">
                <span>{t('optionsFooter')}</span>
                {!isFirefox && (
                    <>
                        <span className="options-footer-sep" aria-hidden="true">·</span>
                        <a
                            className="options-store-link"
                            href={EDGE_STORE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            {t('reviewPromptAction')}
                        </a>
                    </>
                )}
            </footer>
        </main>
    );
};

export default OptionsPage;
