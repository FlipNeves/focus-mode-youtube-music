export type SettingsTab = 'ytm' | 'focus' | 'sessions' | 'language';

export const OPEN_SETTINGS_EVENT = 'fmp:open-settings';

export const openSettingsModal = (tab: SettingsTab = 'ytm'): void => {
    window.dispatchEvent(new CustomEvent<{ tab: SettingsTab }>(OPEN_SETTINGS_EVENT, { detail: { tab } }));
};
