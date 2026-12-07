export const en = {
    // Song defaults
    defaultTitle: 'Song',
    defaultArtist: 'Artist',

    // Focus Mode & shortcuts
    focusMode: 'Focus Mode',
    closeFocusTitle: 'Exit Focus Mode',
    closeFocusAria: 'Close Focus Mode',
    shortcutsHint: 'shortcuts: ← → seek · ↑ ↓ volume · space play/pause',

    // Audio / Video toggle
    avToggleAria: 'Switch between song and video',
    musicMode: 'Song',
    videoMode: 'Video',

    // Player
    albumArtAlt: 'Album cover: {title}',
    play: 'Play',
    pause: 'Pause',
    playMusic: 'Play song',
    pauseMusic: 'Pause song',
    share: 'Share',
    shareAria: 'Share song link',
    linkCopied: 'Link copied!',
    copyFailed: 'Failed to copy link',
    linkUnavailable: 'Could not identify the song',
    goToArtist: 'Go to artist page',
    like: 'Like',
    unlike: 'Remove like',
    likeAria: 'Like song',
    unlikeAria: 'Remove like from song',
    progressAria: 'Song progress',
    progressValueText: '{current} of {total}',

    // Controls
    showLyrics: 'Show lyrics',
    hideLyrics: 'Hide lyrics',
    showLyricsAria: 'Show song lyrics',
    hideLyricsAria: 'Hide song lyrics',
    previous: 'Previous',
    previousAria: 'Previous song',
    next: 'Next',
    nextAria: 'Next song',
    volumeAria: 'Volume: {volume}%',

    // Lyrics
    lyricsHeader: 'Lyrics',
    lyricsLoading: 'Loading lyrics...',
    syncOn: 'Sync On',
    syncOff: 'Sync Off',
    disableAutoScroll: 'Disable auto-scroll',
    enableAutoScroll: 'Enable auto-scroll',
    lyricsNotFound: 'Lyrics not found',
    lyricsFailed: 'Could not load lyrics. Close and reopen the panel to try again.',
    jumpToLyric: 'Jump to this line',

    // Up Next
    upNext: 'Up Next',
    viewQueue: 'View playback queue',
    playThisTrack: 'Play this track',

    // Browser Nav
    navBack: 'Back',
    navBackAria: 'Go back in history',
    navForward: 'Forward',
    navForwardAria: 'Go forward in history',

    // Playlists Menu
    playlists: 'Playlists',
    showPlaylistsAria: 'Show playlists',
    noPlaylistsFound: 'No playlists found',
    viewFullLibrary: 'View full library',

    // Sessions
    sessionPromptTitle: 'You already have an active session',
    sessionPromptQuestion: 'What would you like to do with the new link?',
    sessionNowPlaying: 'is playing right now.',
    sessionPlayNext: 'Play next in this session',
    sessionOpenNew: 'Open in a new session',
    sessionReplace: 'Replace current session',
    sessionCancel: 'Cancel',
    queueFailed: 'Could not add to queue — open the link in a session instead',
    sessionsTitle: 'Sessions',
    sessionsMenuAria: 'Open sessions',
    sessionSwitchAria: 'Switch to session',
    sessionCloseAria: 'Close session',
    sessionCreateAria: 'Open new session',
    sessionNew: 'New session',
    sessionCurrent: 'current',
    playNextTrackToast: 'Song will play next',
    playNextPlaylistToast: 'Playlist will play next',

    // Error Boundary
    errorTitle: 'Something went wrong',
    errorDescription: 'Could not load Focus Mode',
    close: 'Close',

    // PIX Donation (pt-BR only UI)
    pixOpenTitle: 'Support the project',
    pixOpenAria: 'Open PIX donation modal',
    pixCloseAria: 'Close donation modal',
    pixTitle: 'Buy me a coffee ☕',
    pixDescription: 'Scan the QR Code or copy the PIX code',
    pixCodeLabel: 'PIX Copy & Paste Code',
    pixCopyAria: 'Copy PIX code',
    pixCopy: 'Copy',
    pixCopied: '✓ Copied!',
    pixThanks: 'Thanks for your support! 🎵',

    // YTMHealth
    ytmChangedWarning: '[Focus Mode for YouTube Music] YouTube Music changed: "{selector}" ({name}) was not found. Features depending on it may stop working.',

    // Options Page
    optionsPageTitle: 'Focus Mode for YouTube Music · Options',
    optionsSubtitle: 'Extension options',
    optionsSectionFocus: 'Focus Mode',
    optionsAutoOpenLabel: 'Open when music starts',
    optionsAutoOpenDesc: 'Focus Mode opens automatically on the first song of each YouTube Music window.',
    optionsShortcutLabel: 'Keyboard shortcut',
    optionsShortcutDesc: 'Opens and closes Focus Mode from any browser window.',
    optionsShortcutNone: 'No shortcut',
    optionsShortcutChange: 'Change',
    optionsFirefoxShortcutHint: 'In Firefox, change the shortcut at about:addons → gear icon → Manage Extension Shortcuts.',
    optionsSectionYtm: 'YouTube Music',
    optionsCollapseSidebarLabel: 'Keep sidebar collapsed',
    optionsCollapseSidebarDesc: 'Playlists stay in the extension button. When off, the sidebar and ☰ button return to normal.',
    optionsTintLabel: 'Use cover art color in YouTube Music',
    optionsTintDesc: 'Tints the progress bar, play button, and track title with the album cover accent color.',
    optionsSectionSessions: 'Sessions',
    optionsReopenLabel: 'Reopen on browser startup',
    optionsReopenDesc: 'Opens the last active session track paused where you left off. If Ctrl+Shift+T restores the same window, the duplicate is discarded.',
    optionsSectionLanguage: 'Language',
    optionsLanguageLabel: 'Interface language',
    optionsLanguageDesc: 'Choose the language for Focus Mode, menus, and options.',
    optionsLanguageAuto: 'Automatic (browser)',
    optionsLanguageEn: 'English',
    optionsLanguagePtBR: 'Português (Brasil)',
    optionsFooter: 'Changes are saved immediately and apply to all windows.',
} as const;

export type MessageKey = keyof typeof en;
