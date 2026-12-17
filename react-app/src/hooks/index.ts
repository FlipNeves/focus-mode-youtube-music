/**
 * Hooks barrel export
 * 
 * @module hooks
 */

// Main facade hook (backward compatible)
export { useYTMObserver } from './useYTMObserver';

// Specialized hooks
export { useSongState } from './useSongState';
export { usePlayerControls } from './usePlayerControls';
export { useUpNext } from './useUpNext';

// Visualizer hook
export { useVisualizer } from './useVisualizer';

// Sidebar
export { useAutoCollapseSidebar } from './useAutoCollapseSidebar';

// Extension preferences & i18n
export { usePreferences } from './usePreferences';
export { useI18n } from './useI18n';
export { useDocumentPiP, isDocumentPiPSupported } from './useDocumentPiP';
