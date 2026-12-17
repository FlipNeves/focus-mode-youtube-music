import { useEffect } from 'react';
import FocusMode from './features/focus-mode/FocusMode';
import PlaylistsMenu from './features/sidebar/PlaylistsMenu';
import SessionPrompt from './features/sessions/SessionPrompt';
import SessionsMenu from './features/sessions/SessionsMenu';
import PlaylistFilterBar from './features/ytm-enhancements/PlaylistFilterBar';
import CategoryPickerBar from './features/ytm-enhancements/CategoryPickerBar';
import AmbientBackdrop from './features/ytm-enhancements/AmbientBackdrop';
import HeaderSettingsMenu from './features/ytm-enhancements/HeaderSettingsMenu';
import ReloadConfirmModal from './features/ytm-enhancements/ReloadConfirmModal';
import SettingsModal from './features/settings/SettingsModal';
import { useQuickPlayNext } from './features/ytm-enhancements/useQuickPlayNext';
import { usePlayerBarWheelVolume } from './features/ytm-enhancements/usePlayerBarWheelVolume';
import { useShelfDeclutter } from './features/ytm-enhancements/useShelfDeclutter';
import { usePageTransition } from './features/ytm-enhancements/usePageTransition';
import { useEarlyTransition } from './features/ytm-enhancements/useEarlyTransition';
import { useBrowseHeroColor } from './hooks/useBrowseHeroColor';
import { usePreferences } from './hooks/usePreferences';
import { SilentErrorBoundary } from './components/SilentErrorBoundary';
import './features/ytm-enhancements/ytm-theme.css';

function App() {
  const { preferences } = usePreferences();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('fmp-tint-ytm', preferences.tintYouTubeMusic);
    root.classList.toggle('fmp-clean-home', preferences.cleanHome);
    root.classList.toggle('fmp-hide-podcasts', preferences.hidePodcasts);
    root.classList.toggle('fmp-ambient-active', preferences.pageBackdrop !== 'off');
    root.classList.toggle('fmp-floating-player', preferences.floatingPlayerBar);
    root.classList.toggle('fmp-enhanced-cards', preferences.enhancedCards);
    root.classList.toggle('fmp-screen-effects', preferences.screenEffects);
  }, [
    preferences.tintYouTubeMusic,
    preferences.cleanHome,
    preferences.hidePodcasts,
    preferences.pageBackdrop,
    preferences.floatingPlayerBar,
    preferences.enhancedCards,
    preferences.screenEffects,
  ]);

  useQuickPlayNext(preferences.quickPlayNext);
  usePlayerBarWheelVolume();
  useShelfDeclutter(preferences.cleanHome, preferences.hidePodcasts);
  usePageTransition(preferences.enhancedCards);
  useBrowseHeroColor(preferences.enhancedCards);
  useEarlyTransition(preferences.earlyTransitionSeconds);

  return (
    <>
      <SilentErrorBoundary name="AmbientBackdrop">
        <AmbientBackdrop mode={preferences.pageBackdrop} screenEffects={preferences.screenEffects} />
      </SilentErrorBoundary>
      <FocusMode />
      <SilentErrorBoundary name="PlaylistsMenu">
        <PlaylistsMenu />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="SessionsMenu">
        <SessionsMenu />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="HeaderSettingsMenu">
        <HeaderSettingsMenu />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="SessionPrompt">
        <SessionPrompt />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="PlaylistFilterBar">
        <PlaylistFilterBar />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="CategoryPickerBar">
        <CategoryPickerBar enabled={preferences.compactCategories} />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="SettingsModal">
        <SettingsModal />
      </SilentErrorBoundary>
      <SilentErrorBoundary name="ReloadConfirmModal">
        <ReloadConfirmModal />
      </SilentErrorBoundary>
    </>
  );
}

export default App;
