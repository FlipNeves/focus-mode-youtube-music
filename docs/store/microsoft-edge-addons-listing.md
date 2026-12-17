# Guia de Publicação & ASO — Microsoft Edge Add-ons (`Aura for YouTube Music v2.1.0`)

Documento pronto para copiar e colar no **Microsoft Partner Center** com base nos dados históricos (*all-time*) da extensão e nas regras oficiais de política e ranqueamento da **Microsoft Edge Add-ons Store**.

---

## 1. Diagnóstico dos Dados *All-Time* (Jan–Dez 2026)

### Aquisições vs. Usuários Ativos
- **Total de instalações (*all-time*, Jan–Dez 2026)**: **597** (`Jan: 6`, `Fev: 41`, `Mar: 51`, `Abr: 29`, `Mai: 73`, `Jun: 50`, `Jul: 64`, `Ago: 75`, `Set: 81`, `Out: 79`, `Nov: 34`, `Dez 1–16: 14`).
- **Base ativa (`2026-12-13`)**: **136 usuários totais** (**119 Enabled** / **17 Disabled**, `12,5%` desativados).
  - Pico histórico: **150 totais / 130 Enabled** em `2026-11-15`.
  - Pico de `Disabled`: **23 / 147 (`15,6%`)** em `2026-11-08`.
- **Causa real da queda de 150 → 136**: **não foi abandono em massa**. A retenção ativa permaneceu estável (`119–130`), enquanto **as novas instalações mensais caíram 57% em novembro (`79 → 34`)** e seguem baixas em dezembro (`14` na metade do mês).
- **Conclusão estratégica**: o gargalo principal é **descoberta orgânica no topo das buscas**, seguido pela redução da taxa de `Disabled` (`12,5%–15,6%`) com uma UI mais estável, clara e confortável.

### Distribuição Regional (`2026-12-13`, `n = 136`)
| Região (cluster Partner Center) | Usuários em 13/12 | Participação | Pico histórico |
|---|---:|---:|---|
| **United States** (Américas) | **80** | **58,8%** | `90` (`2026-11-01`) |
| **Korea** (Ásia-Pacífico / APAC) | **29** | **21,3%** | `51` (`2026-11-15`) |
| **Ireland** (Europa / EMEA) | **27** | **19,9%** | `37` (`2026-11-22`) |

### Distribuição por Idioma (`2026-12-13`, `n = 136`)
| Idioma | Usuários em 13/12 | Participação | Ação na Loja (`_locales` + Partner Center) |
|---|---:|---:|---|
| **Inglês (`en-US` 61 + `en-GB` 13)** | **74** | **54,4%** | Listagem principal `en-US` otimizada para SEO e conforto |
| **Espanhol (`es-419` 10 + `es` 7)** | **17** | **12,5%** | **Nova listagem `_locales/es`** — já superou PT mesmo sem tradução prévia |
| **Português (`pt-BR` 14 + `pt-PT` 1)** | **15** | **11,0%** | Listagem `pt-BR` otimizada |
| **Chinês (`zh-CN` 9 + `zh-TW` 1)** | **10** | **7,4%** | **Nova listagem `_locales/zh_CN`** — chegou a `17` ativos em `2026-11-08` |
| **Cobertura combinada** | **116 / 136** | **85,3%** | Cobertura direta de 85,3% da base ativa |

---

## 2. Configurações Gerais no Partner Center

- **ID da Extensão**: `pldfnpciekkfilhlaeoncmejmdhkhjci`
- **URL Canônica da Loja**: `https://microsoftedge.microsoft.com/addons/detail/pldfnpciekkfilhlaeoncmejmdhkhjci`
- **Pacote para Upload**: gerar com `npm run package:edge` dentro de `react-app/` → `react-app/aura-for-youtube-music-v2.1.0-edge.zip`
- **Primary Category (Properties)**: **`Entertainment`**
  - *Por quê*: concentra o público de streaming/música e tem menor atrito de intenção do que categorias corporativas genéricas, mantendo relevância para buscas de YouTube Music. (Alternativa secundária válida caso mude de estratégia: `Functionality & UI`).
- **Website URL**: `https://github.com/FlipNeves/focus-mode-youtube-music`
- **Support URL**: `https://github.com/FlipNeves/focus-mode-youtube-music/issues`
- **Privacy Policy URL**: `https://github.com/FlipNeves/focus-mode-youtube-music/blob/main/PRIVACY.md`

---

## 3. Copy Completa por Idioma (SEO + Sensação de Necessidade e Conforto)

> [!IMPORTANT]
> O **Nome** e a **Descrição Curta** abaixo já estão sincronizados em `react-app/public/_locales/*/messages.json` dentro dos limites rígidos do Partner Center (**Nome ≤ 45 caracteres sem emojis** e **Descrição Curta ≤ 132 caracteres**). No Partner Center, eles são lidos automaticamente do `.zip`.

---

### 3.1 English (`en-US`) — 54,4% da base

- **Manifest Name (`extName` — 38/45 chars)**:
  `Aura for YouTube Music — Theme & Focus`
- **Short Description (`extDescription` — 127/132 chars)**:
  `Transform YouTube Music into a calm, modern player: dynamic cover theme, full-screen focus mode, synced lyrics, PiP & sessions.`

#### Detailed Description (`en-US` — copiar e colar no Partner Center)

```text
Turn YouTube Music into a calm, distraction-free space designed for deep listening, focus, and everyday comfort.

By default, YouTube Music feels cluttered with Shorts shelves, promo banners, harsh flat black panels, and a single tab that loses your queue the moment you click a new link. Aura for YouTube Music transforms the entire player into a living smoked-glass interface that adapts gently to the album cover you are listening to — making every session feel intentional, restful, and effortless.

Why listeners keep Aura open all day:

LIVING SMOKED-GLASS REDESIGN
• Dynamic Ambient Backdrop: Replace the flat black background with a living aurora or blurred album art that shifts softly with each track.
• Floating Glass Player Dock: A refined, translucent player bar with cover-tinted progress and intuitive scroll-wheel volume control.
• Upgraded Playlists & Albums: Frosted-glass headers, elevated cards, active-track highlighting, instant in-playlist search/filter, and smooth page transitions.
• Clean Home, Zero Noise: Automatically hide "Heard on Shorts", Shorts, Samples, promo banners, and optionally Podcasts — plus a compact, configurable "Categories" menu.

IMMERSIVE FOCUS MODE & SYNCED LYRICS
• One-Click Full-Screen Sanctuary: Open Focus Mode from the player bar or with Alt+Shift+F from any window to keep only the album cover, audio visualizer, controls, clock, and "Up Next" preview.
• Real-Time Synced Lyrics: Follow songs line-by-line via LRCLIB, click any verse to jump straight to that moment, adjust lyrics timing offset per track, or fall back cleanly to plain lyrics.
• Picture-in-Picture (PiP) & Command Palette: Pop out a compact floating mini-player while working in other apps, or trigger actions fast from the command palette.

EFFORTLESS CONTROL & PROTECTED SESSIONS
• 1-Click "Play Next": Queue any song or playlist right from hover buttons across Home, search, playlists, and albums without breaking your flow.
• Smooth Early Track Transition: Optionally fade out and transition X seconds before the end of each track.
• Multiple Listening Sessions: Opening a YouTube Music link while music is playing asks whether to play next in your current session, open a dedicated session window, or replace it — never wiping out your queue by accident.

PRIVACY-FIRST & LIGHTWEIGHT
• Minimal permissions: Requires only local browser storage and access to music.youtube.com — no browsing history access, no account, no ads, and no analytics.
• Lyrics are fetched on demand from LRCLIB only when the lyrics panel is open.

Formerly known as Focus Mode for YouTube Music (Focus Music Player) — now evolved into Aura for YouTube Music.

Disclaimer: Aura for YouTube Music is an independent extension and is not affiliated with, endorsed by, or sponsored by YouTube or Google LLC.
```

#### Search Terms (`en-US` — 7/7, máx. 30 chars cada)
1. `youtube music theme` *(19)*
2. `youtube music focus mode` *(24)*
3. `youtube music lyrics` *(20)*
4. `youtube music dark mode` *(23)*
5. `youtube music redesign` *(22)*
6. `youtube music mini player` *(25)*
7. `youtube music cleaner` *(21)*

#### What's New (`v2.1.0` — `en-US`)
```text
• Rebranded to Aura for YouTube Music with the new Obsidian Disc icon.
• Full-width album tracklists and smoother 1-click "Play next" queuing without page scroll jumps.
• In-page smoked-glass Settings modal, Picture-in-Picture mini-player, smooth early track fade, and configurable Home Categories.
• Improved lyrics skeleton handling and overall visual consistency across playlists, albums, and Focus Mode.
```

---

### 3.2 Português (Brasil) (`pt-BR`) — 11,0% da base

- **Manifest Name (`extName` — 41/45 chars)**:
  `Aura for YouTube Music — Tema e Modo Foco`
- **Short Description (`extDescription` — 128/132 chars)**:
  `Transforme o YouTube Music em um player calmo e elegante: tema da capa, modo foco em tela cheia, letras sincronizadas e sessões.`

#### Detailed Description (`pt-BR` — copiar e colar no Partner Center)

```text
Transforme o YouTube Music em um ambiente calmo, confortável e livre de distrações para trabalhar, estudar ou simplesmente ouvir música.

Sem extensões, o YouTube Music mistura prateleiras de Shorts, banners promocionais, fundo preto chapado e uma única fila que se perde ao abrir um link novo. O Aura for YouTube Music envolve toda a experiência em vidro fumê translúcido que respira junto com a capa do álbum — trazendo conforto visual e controle imediato em cada clique.

Por que quem testa não volta para o padrão:

VISUAL EM VIDRO VIVO
• Plano de Fundo Adaptativo: Troque o preto chapado por uma aurora viva ou capa borrada que acompanha suavemente cada música.
• Player Bar Flutuante: Barra inferior em cápsula translúcida com cor de destaque da capa e controle de volume pela rodinha do mouse.
• Playlists e Álbuns Renovados: Cabeçalhos em vidro fosco, cards com elevação, destaque na faixa ativa, filtro instantâneo dentro de playlists e transições suaves.
• Início Sem Ruído: Oculte "Tocou no Shorts", Shorts, Samples, banners e, se quiser, Podcasts — além do botão situacional "Categorias" configurável.

MODO FOCO E LETRAS SINCRONIZADAS
• Tela Cheia Sem Distrações: Abra o Modo Foco com um clique ou pelo atalho Alt+Shift+F de qualquer janela, com capa em destaque, visualizador de áudio, relógio e fila "A seguir".
• Letras em Tempo Real: Acompanhe verso por verso via LRCLIB, clique em qualquer linha para pular para aquele trecho e ajuste a sincronia por música quando precisar.
• Mini-Player PiP e Paleta de Comandos: Leve um mini-player flutuante para outros apps ou navegue rápido pelo teclado.

CONTROLE RÁPIDO E SESSÕES PROTEGIDAS
• "Tocar a seguir" em 1 Clique: Adicione músicas e playlists à fila direto no botão + dos cards, buscas, playlists e álbuns sem interromper o que está tocando.
• Transição Suave Antecipada: Faça fade-out e pule para a próxima faixa alguns segundos antes do fim.
• Múltiplas Sessões: Ao abrir um link do YouTube Music com música tocando, escolha entre tocar a seguir na sessão atual, abrir em nova janela dedicada ou substituir — sem perder sua fila.

PRIVACIDADE E LEVEZA
• Permissões mínimas: Usa apenas armazenamento local (storage) e acesso restrito a music.youtube.com — sem leitura de histórico, sem conta, sem anúncios e sem rastreamento.
• As letras são consultadas na base pública LRCLIB somente quando o painel de letra está aberto.

Antes conhecido como Focus Mode for YouTube Music — agora evoluído para Aura for YouTube Music.

Aviso: Aura for YouTube Music é uma extensão independente e não possui afiliação, patrocínio ou endosso do YouTube ou Google LLC.
```

#### Search Terms (`pt-BR` — 7/7, máx. 30 chars cada)
1. `tema youtube music` *(18)*
2. `modo foco youtube music` *(23)*
3. `letra youtube music` *(19)*
4. `visual youtube music` *(20)*
5. `player youtube music` *(20)*
6. `sessoes youtube music` *(21)*
7. `limpar youtube music` *(20)*

#### What's New (`v2.1.0` — `pt-BR`)
```text
• Novo nome Aura for YouTube Music com o ícone Obsidian Disc.
• Lista de músicas em largura total nos álbuns e botão rápido "Tocar a seguir" sem voltar a página ao topo.
• Novo modal de Configurações em vidro fosco direto na página, mini-player Picture-in-Picture, transição suave entre faixas e menu de Categorias no Início.
• Correções no carregamento de letras e acabamento visual consistente em todas as telas.
```

---

### 3.3 Español (`es` / `es-419`) — 12,5% da base (sem listagem até hoje)

- **Manifest Name (`extName` — 44/45 chars)**:
  `Aura for YouTube Music — Tema y Modo Enfoque`
- **Short Description (`extDescription` — 130/132 chars)**:
  `Transforma YouTube Music en un reproductor cómodo y elegante: tema dinámico, modo enfoque en pantalla completa, letras y sesiones.`

#### Detailed Description (`es` — copiar e colar no Partner Center)

```text
Convierte YouTube Music en un espacio tranquilo, cómodo y sin distracciones para estudiar, trabajar o disfrutar tu música cada día.

Por defecto, YouTube Music muestra estantes de Shorts, avisos promocionales, fondos planos y una sola cola que se pierde al abrir otro enlace. Aura for YouTube Music renueva toda la interfaz con cristal ahumado que adopta suavemente los colores de cada portada, brindando descanso visual y control en un clic.

Lo que cambia desde el primer minuto:

REDISEÑO EN CRISTAL AHUMADO VIVO
• Fondo Ambiental Dinámico: Sustituye el negro plano por una aurora viva o portada difuminada que acompaña cada canción.
• Barra de Reproducción Flotante: Cápsula translúcida con acento de color de la portada y volumen con la rueda del ratón.
• Playlists y Álbumes Mejorados: Cabeceras en cristal esmerilado, tarjetas con relieve, pista activa resaltada, filtro instantáneo en playlists y transiciones fluidas.
• Inicio Limpio, Sin Ruido: Oculta Shorts, Samples, banners promocionales y opcionalmente Podcasts, además de un menú compacto de "Categorías".

MODO ENFOQUE Y LETRAS SINCRONIZADAS
• Pantalla Completa Sin Distracciones: Abre el Modo Enfoque desde el reproductor o con Alt+Shift+F desde cualquier ventana, con visualizador de audio, reloj discreto y vista previa "A continuación".
• Letras en Tiempo Real: Sigue cada verso vía LRCLIB, haz clic en cualquier línea para saltar a ese momento y ajusta el desfase de sincronía por canción.
• Mini-Reproductor PiP y Paleta de Comandos: Mantén un reproductor flotante mientras trabajas en otras apps o controla todo con atajos de teclado.

CONTROL EN 1 CLIC Y SESIONES PROTEGIDAS
• Botón Rápido "Reproducir a continuación": Añade canciones o playlists a la fila con un solo clic desde Inicio, búsqueda, playlists y álbumes sin cortar tu música.
• Transición Suave Anticipada: Realiza un fade-out elegante segundos antes de terminar cada pista.
• Múltiples Sesiones: Al abrir un enlace de YouTube Music mientras escuchas música, elige reproducirlo a continuación, abrir una sesión dedicada o reemplazar la actual sin perder tu cola.

PRIVACIDAD PRIMERO Y LIGEREZA
• Permisos mínimos: Solo almacenamiento local y acceso a music.youtube.com — sin historial de navegación, sin cuentas, sin anuncios y sin analíticas.
• Las letras se consultan en LRCLIB únicamente cuando abres el panel de letras.

Antes conocida como Focus Mode for YouTube Music — ahora evolucionada a Aura for YouTube Music.

Aviso: Aura for YouTube Music es una extensión independiente y no está afiliada, respaldada ni patrocinada por YouTube ni Google LLC.
```

#### Search Terms (`es` — 7/7, máx. 30 chars cada)
1. `tema youtube music` *(18)*
2. `modo enfoque youtube music` *(26)*
3. `letras youtube music` *(20)*
4. `modo oscuro youtube music` *(25)*
5. `reproductor youtube music` *(25)*
6. `sesiones youtube music` *(23)*
7. `limpiar youtube music` *(21)*

#### What's New (`v2.1.0` — `es`)
```text
• Nuevo nombre Aura for YouTube Music con el icono Obsidian Disc.
• Lista de canciones a ancho completo en álbumes y botón rápido "Reproducir a continuación" sin saltos al inicio de la página.
• Nuevo panel de configuración en la misma pantalla, mini-reproductor PiP, transición suave entre pistas y menú de Categorías en Inicio.
```

---

### 3.4 简体中文 (`zh-CN`) — 7,4% da base (pico de 17 ativos em Nov/2026)

- **Manifest Name (`extName` — 33/45 chars)**:
  `Aura for YouTube Music — 主题与专注模式`
- **Short Description (`extDescription` — 57/132 chars)**:
  `将 YouTube Music 升级为静谧优雅的播放器：封面动态主题、全屏专注模式、同步歌词、画中画与多会话播放队列。`

#### Detailed Description (`zh-CN` — copiar e colar no Partner Center)

```text
将 YouTube Music 打造成静谧、舒适、无干扰的沉浸式音乐空间，适合工作、学习与日常专注聆听。

默认的 YouTube Music 充斥着 Shorts 短视频推荐、推广横幅与生硬的纯黑背景，而且点击新链接时很容易覆盖当前播放队列。Aura for YouTube Music 为整个页面带来随专辑封面呼吸的磨砂玻璃视觉重塑，让每一次听歌都更加顺滑舒心。

核心体验升级：

灵动磨砂玻璃界面
• 动态封面氛围背景：用随歌曲柔缓变化的极光渐变或模糊封面取代生硬纯黑背景。
• 悬浮玻璃播放栏：半透明胶囊底栏，结合封面主题色进度条与滚轮音量调节。
• 歌单与专辑全面优化：磨砂玻璃头部、卡片悬停微抬、当前曲目高亮、歌单内实时搜索筛选与流畅页面过渡。
• 清爽首页去噪：自动隐藏 Shorts、Samples、推广横幅及可选播客栏，并提供可自定义的简洁“分类”菜单。

沉浸式全屏专注模式与同步歌词
• 一键进入专注模式：从底栏或任意窗口使用快捷键 Alt+Shift+F 打开全屏播放器，保留专辑封面、音频可视化频谱、轻量时钟与“接下来播放”预览。
• 实时同步歌词：通过 LRCLIB 获取逐行歌词，点击任意歌词即可跳转播放，并支持按歌曲微调歌词时间偏移。
• 画中画 (PiP) 与命令面板：使用其他应用时可弹出悬浮迷你播放器，或通过键盘快捷键快速切换功能。

一键顺滑控制与多会话保护
• 一键“下一首播放”：在首页、搜索、歌单和专辑列表中悬停即可快速加入队列，不打断当前节奏。
• 平滑提前切歌：支持在歌曲结束前数秒淡出并平滑切换至下一首。
• 多会话窗口管理：播放音乐时打开新的 YouTube Music 链接，可自由选择加入当前队列、在新会话窗口打开或替换当前会话，再也不用担心误清队列。

隐私优先、轻量纯净
• 最小权限原则：仅使用本地存储 (storage) 与 music.youtube.com 页面权限，不读取浏览历史，无账号、无广告、无统计追踪。
• 仅在打开歌词面板时向公开歌词库 LRCLIB 请求当前歌曲歌词。

原名 Focus Mode for YouTube Music，现已全面升级为 Aura for YouTube Music。

声明：Aura for YouTube Music 为独立扩展程序，与 YouTube 或 Google LLC 无任何关联、认可或赞助关系。
```

#### Search Terms (`zh-CN` — 7/7, máx. 30 chars cada)
1. `youtube music 主题` *(16)*
2. `youtube music 专注模式` *(18)*
3. `youtube music 歌词` *(16)*
4. `youtube music 界面美化` *(18)*
5. `youtube music 画中画` *(17)*
6. `youtube music 暗黑模式` *(18)*
7. `aura youtube music` *(18)*

#### What's New (`v2.1.0` — `zh-CN`)
```text
• 全新品牌名称 Aura for YouTube Music 与 Obsidian Disc 图标。
• 修复专辑页曲目列表宽度限制，并优化一键“下一首播放”按钮，避免页面跳回顶部。
• 新增页内磨砂玻璃设置弹窗、画中画迷你播放器、平滑提前切歌与可配置首页分类菜单。
```

---

## 4. Notes for Certification (Revisores do Partner Center)

Cole o texto abaixo no campo **Notes for certification** ao enviar o pacote no Partner Center:

```text
Thank you for reviewing Aura for YouTube Music v2.1.0 (an update and rebrand of our existing listing, formerly "Focus Mode for YouTube Music").

Key points for certification:
1. Permissions: Only "storage" (chrome.storage.local for user preferences, pinned playlists, per-track lyric offsets, and session window IDs) and host permission "https://music.youtube.com/*" are requested. No browsing history, cookies, or third-party websites are accessed.
2. External API disclosure: Lyrics are fetched on demand exclusively from the public LRCLIB API (https://lrclib.net) only when the user opens the Lyrics panel inside Focus Mode, sending only song title, artist, and duration.
3. Testing instructions:
   - Open https://music.youtube.com (a free account or guest playback is sufficient; no paid subscription is required).
   - Start any track to see the smoked-glass backdrop, floating player bar, and Focus Mode button in the bottom-right player controls.
   - Press Alt+Shift+F (or click the Focus Mode icon) to open Focus Mode, toggle Lyrics, or open the in-page Settings modal from the gear icon.
   - Open a second YouTube Music link while playing to verify the multi-session prompt.
```

---

## 5. Mapa de Assets Visuais e Ordem Recomendada de Capturas

Todos os assets oficiais gerados na v2.1.0 já estão em [react-app/branding/](file:///c:/Users/filipe.goncalves/source/person/ytbMusicExtension/react-app/branding):

| Asset | Dimensão | Arquivo no repositório | Uso no Partner Center |
|---|---|---|---|
| **Logo da Loja** | `300×300` | [store-logo-300.png](file:///c:/Users/filipe.goncalves/source/person/ytbMusicExtension/react-app/branding/store-logo-300.png) | Obrigatório em todos os idiomas (pode duplicar entre idiomas no Partner Center) |
| **Small Promo Tile** | `440×280` | [small-tile-440x280.png](file:///c:/Users/filipe.goncalves/source/person/ytbMusicExtension/react-app/branding/store/small-tile-440x280.png) | Cartões de busca/categoria da loja |
| **Large Marquee Tile** | `1400×560` | `en-US`: [large-tile-1400x560.png](file:///c:/Users/filipe.goncalves/source/person/ytbMusicExtension/react-app/branding/store/en-US/large-tile-1400x560.png) / `pt-BR`: [large-tile-1400x560.png](file:///c:/Users/filipe.goncalves/source/person/ytbMusicExtension/react-app/branding/store/pt-BR/large-tile-1400x560.png) | Banner de destaque na vitrine |
| **Screenshots (`1280×800`)** | `1280×800` | `react-app/branding/store/en-US/1..5` e `pt-BR/1..5` | Ordem recomendada: `1` Modo Foco → `2` Visual em Vidro Vivo → `3` Player & Fila Expandidos → `4` Controle em 1 Clique → `5` Múltiplas Sessões |

- **Para `es` e `zh-CN`**: até produzir capturas localizadas, reutilize os screenshots e o banner `1400×560` de `en-US` (usando a opção de duplicação de assets no Partner Center) — o impacto visual é imediato e evita deixar o idioma sem imagens.
- **Observação de polimento futuro (opcional)**: nos slides `pt-BR` `1-modo-foco-1280x800.png` e `2-visual-renovado-1280x800.png`, pequenos rótulos internos do print (`UP NEXT`, `Categories`) aparecem em inglês; se desejar perfeição visual em PT-BR depois, vale recapturar esses dois frames com a interface 100% em português e adicionar um 6º slide dedicado às **Letras Sincronizadas + PiP**.

---

## 6. Checklist Pré-Envio & Plano de Acompanhamento (30 Dias)

### Antes de clicar em *Submit*
- [ ] Rodar `npm test`, `npm run lint` e `npm run package:edge` em `react-app/` (gera `aura-for-youtube-music-v2.1.0-edge.zip`).
- [ ] Subir `aura-for-youtube-music-v2.1.0-edge.zip` na aba **Packages** do Partner Center.
- [ ] Selecionar **Entertainment** em **Properties** e confirmar URLs públicas (`Website`, `Support`, `Privacy Policy`).
- [ ] Preencher **Store listings** para os **4 idiomas**: `en-US`, `pt-BR`, `es` (ou `es-419`) e `zh-CN` com as descrições, 7 *search terms*, *What's New* e assets acima.
- [ ] Colar as **Notes for certification** e enviar para revisão.

### Métricas para acompanhar nos primeiros 30 dias
1. **Recuperação de aquisições mensais**: sair de `34` (Nov) / `14` (Dez parcial) de volta para **`80+` novas instalações/mês** com o ganho de buscas em `en`, `es`, `pt-BR` e `zh-CN`.
2. **Redução da taxa de `Disabled`**: cair de **`12,5%–15,6%`** para **abaixo de `10%`** (efeito das correções recentes + onboarding mais claro).
3. **Avaliações orgânicas**: acompanhar novos reviews gerados pelo convite discreto no modal de Configurações e responder rapidamente a todos na loja.
