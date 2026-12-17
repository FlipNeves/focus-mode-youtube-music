# 🎵 Aura for YouTube Music

<div align="center">

A browser extension _(formerly Focus Mode for YouTube Music)_ that transforms YouTube Music into a calm, living smoked-glass experience with dynamic cover aura, full-screen **Focus Mode**, real-time synced lyrics, and protected listening sessions.

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue?style=flat-square)](https://developer.chrome.com/docs/extensions/mv3/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-Rolldown-646CFF?style=flat-square&logo=vite)](https://vitejs.dev/)

**[Install on Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/pldfnpciekkfilhlaeoncmejmdhkhjci)**

</div>

---

## ✨ Features

### Living Smoked-Glass Redesign
Transform every YouTube Music screen into a cohesive, restful dark-glass interface:

- **Dynamic Ambient Backdrop** — choose between an animated cover-art aurora (`Live Aurora`), blurred album art, or default YouTube Music black
- **Floating Glass Player Dock** — frosted-glass bottom capsule with cover-tinted progress bar and mouse-wheel volume control
- **Upgraded Playlists, Albums & Cards** — frosted-glass headers, full-width album tracklists, hover lift, active-track highlight, instant in-playlist search/filter, and smooth SPA page transitions
- **Clean Home & Situational Categories** — automatically hide *"Heard on Shorts"*, Shorts, Samples, promo banners, and optionally Podcasts, plus replace the mood chip strip with a configurable **Categories** menu
- **Atmospheric Screen Effects** — subtle light motes, film grain, and playback glow synced to playing state
- **In-Page Settings Modal** — configure everything live on YouTube Music without leaving your music

### Focus Mode
Immersive full-screen sanctuary that eliminates visual distractions:

- **Featured Album Cover** with dynamic mesh, blurred cover, or pure OLED backdrop
- **Audio Visualizer** with real-time Web Audio API frequency bars and smooth animated fallback
- **Synchronized Lyrics (LRCLIB)** — real-time line-by-line tracking, click-to-seek, per-track timing offset adjustment, and plain-lyrics fallback
- **Picture-in-Picture (PiP) Mini-Player** — pop out a compact floating player while working in other windows
- **Command Palette & Shortcuts** — `Alt+Shift+F` opens/closes Focus Mode from any browser window; `ESC` to exit, `Space` to play/pause, arrows to seek and adjust volume
- **Optional Clock & "Up Next" Preview** — smart queue extraction with video/MV filtering and autoplay support

### Effortless Queue & Multiple Sessions
Opening a YouTube Music link no longer destroys your current queue:

- **1-Click "Play Next"** — quick `+` action on hover over songs and playlists across Home, search, playlists, and albums without interrupting playback
- **Smooth Early Track Transition** — optionally fade out and advance `3–12s` before the end of each track
- **Protected Session Prompt** — when opening a link while music is playing, choose to **play next**, open a **new dedicated session window**, **replace** the current session, or cancel
- **Sessions Menu** in the nav bar — switch between sessions, pause others, or promote the current tab
- **Survives Browser Restarts** — optionally reopens your last active session paused where you left off (`Ctrl+Shift+T` restoration is recognized automatically)

### Options
Open the in-page **Settings** modal from the YouTube Music header/Focus Mode gear icon, or right-click the extension icon → **Options** (`edge://extensions` / `chrome://extensions`):

- **YouTube Music**: full-page ambient backdrop (`Live Aurora` / `Blurred album art` / `Off`), floating glass player dock, upgraded cards & animations, atmospheric screen effects, cover-art accent tint, hide Shorts/Samples, hide Podcasts, situational Categories menu, keep sidebar collapsed, 1-click "Play next" button, smooth early track transition (`Off`, `3s`, `5s`, `8s`, `12s`)
- **Focus Mode**: auto-open when music starts, backdrop style (`Mesh` / `Blur` / `OLED`), show clock, lyrics font size, keyboard shortcut (`edge://extensions/shortcuts` or `chrome://extensions/shortcuts`)
- **Sessions**: reopen on browser startup, external link behavior (`Always ask` / `Play next` / `New session` / `Replace`)
- **Language**: Automatic, English, or Português (Brasil)

---

## 🏗️ Architecture

```
ytbMusicExtension/
├── docs/store/                   # Store listing copy, ASO strategy & certification notes
├── PRIVACY.md                    # Bilingual Privacy Policy (EN / PT-BR)
└── react-app/                    # Main application (v2.1.0)
    ├── branding/                 # Obsidian Disc icons & Microsoft Edge Store assets
    ├── options.html              # Extension options page entry
    ├── vite.config.ts            # Build: background + options page (ES modules)
    ├── vite.content.config.ts    # Build: content script (single IIFE, no shared chunks)
    ├── public/
    │   ├── manifest.json         # Manifest V3 configuration
    │   ├── _locales/             # Store metadata locales (en, pt_BR, es, zh_CN)
    │   ├── interceptor.js        # Page context (world: MAIN): player API, play next
    │   └── reload-guard.js       # Page context (world: MAIN): themed reload confirmation
    ├── scripts/
    │   ├── build-firefox.mjs     # Generates Firefox MV3 build (dist-firefox/)
    │   └── package-edge.mjs      # Validates Store limits & packages Edge .zip
    └── src/
        ├── background/           # Service worker: sessions, shortcut, reopen on startup
        ├── content/              # Content script entry
        ├── options/              # Options page
        ├── features/
        │   ├── focus-mode/       # Focus Mode, Lyrics, PiP, Visualizer, Command Palette
        │   ├── sessions/         # Link prompt and sessions menu
        │   ├── settings/         # In-page Settings modal
        │   ├── sidebar/          # Pinned & saved playlists popover
        │   └── ytm-enhancements/ # Ambient backdrop, clean Home, Categories, 1-click queue
        ├── hooks/                # Song/time state, controls, preferences, visualizer
        ├── services/             # YTMBridge, Preferences, Lyrics, Color, Sessions, Packaging
        ├── i18n/                 # Runtime translations (en, pt-BR)
        └── constants.ts          # Store URL, selectors and timing constants
```

---

## 🛠️ Tech Stack

| Technology | Version | Usage |
|---|---|---|
| **React** | 19.2 | Focus Mode, Settings Modal & Options UI |
| **TypeScript** | 5.9 | Static typing |
| **Vite (Rolldown)** | 7.2 | Build and bundling |
| **Vitest** | 4.1 | Unit tests |
| **Manifest V3** | - | Extension architecture |
| **qrcode.react** | 4.2 | PIX QR Code generation |

---

## 🚀 Installation & Build

### For Users
- **[Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/pldfnpciekkfilhlaeoncmejmdhkhjci)** (recommended — automatic updates)

**Chrome, Brave, Opera and other Chromium browsers (manual install):**
1. Download the `.zip` from the [latest release](https://github.com/FlipNeves/focus-mode-youtube-music/releases/latest)
2. Extract it to a permanent folder
3. Go to `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the extracted folder

### For Developers
```bash
git clone https://github.com/FlipNeves/focus-mode-youtube-music.git
cd focus-mode-youtube-music/react-app
npm install

npm test             # Run unit tests
npm run lint         # Run ESLint
npm run build        # Chrome / Edge → dist/
npm run package:edge # Validate Store limits & generate Edge .zip
npm run build:firefox # Firefox 128+ → dist-firefox/
```

**Permissions:** only `storage` and `https://music.youtube.com/*` — no browsing history access.

---

## ⌨️ Shortcuts

| Shortcut | Action |
|---|---|
| `Alt+Shift+F` | Open/close Focus Mode (from any browser window) |
| `ESC` | Exit Focus Mode |
| `Space` | Play / Pause |
| `←` / `→` | Seek -10s / +10s |
| `↑` / `↓` | Volume +5 / -5 |
| Click album cover | Play / Pause |
| Click progress bar | Seek in track |
| Click lyric line | Jump to that timestamp |

---

## 📄 License

Licensed under the MIT License. See [LICENSE.txt](LICENSE.txt) for details.
