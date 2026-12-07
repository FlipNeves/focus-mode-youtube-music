import { useEffect, useState } from 'react';
import {
    DEFAULT_PREFERENCES,
    loadPreferences,
    onPreferencesChange,
    savePreferences,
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
    const t = (key: MessageKey) => translate(locale, key);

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
                    <h1>Focus Mode for YouTube Music</h1>
                    <p>{t('optionsSubtitle')}</p>
                </div>
            </header>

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
                <h2>{t('optionsSectionYtm')}</h2>
                <Toggle
                    label={t('optionsCollapseSidebarLabel')}
                    description={t('optionsCollapseSidebarDesc')}
                    checked={preferences.collapseSidebar}
                    onChange={(value) => update({ collapseSidebar: value })}
                />
                <Toggle
                    label={t('optionsTintLabel')}
                    description={t('optionsTintDesc')}
                    checked={preferences.tintYouTubeMusic}
                    onChange={(value) => update({ tintYouTubeMusic: value })}
                />
            </section>

            <section className="options-section">
                <h2>{t('optionsSectionSessions')}</h2>
                <Toggle
                    label={t('optionsReopenLabel')}
                    description={t('optionsReopenDesc')}
                    checked={preferences.reopenOnStartup}
                    onChange={(value) => update({ reopenOnStartup: value })}
                />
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
                {t('optionsFooter')}
            </footer>
        </main>
    );
};

export default OptionsPage;
