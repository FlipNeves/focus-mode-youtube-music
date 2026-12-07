import type { MessageKey } from './en';

export const ptBR: Record<MessageKey, string> = {
    // Song defaults
    defaultTitle: 'Música',
    defaultArtist: 'Artista',

    // Focus Mode & shortcuts
    focusMode: 'Modo Foco',
    closeFocusTitle: 'Sair do Modo Foco',
    closeFocusAria: 'Fechar modo foco',
    shortcutsHint: 'atalhos: ← → tempo · ↑ ↓ volume · espaço pausa',

    // Audio / Video toggle
    avToggleAria: 'Alternar entre música e vídeo',
    musicMode: 'Música',
    videoMode: 'Vídeo',

    // Player
    albumArtAlt: 'Capa do álbum: {title}',
    play: 'Reproduzir',
    pause: 'Pausar',
    playMusic: 'Reproduzir música',
    pauseMusic: 'Pausar música',
    share: 'Compartilhar',
    shareAria: 'Compartilhar link da música',
    linkCopied: 'Link copiado!',
    copyFailed: 'Falha ao copiar link',
    linkUnavailable: 'Não foi possível identificar a música',
    goToArtist: 'Ir para a página do artista',
    like: 'Curtir',
    unlike: 'Remover curtida',
    likeAria: 'Curtir música',
    unlikeAria: 'Remover curtida da música',
    progressAria: 'Progresso da música',
    progressValueText: '{current} de {total}',

    // Controls
    showLyrics: 'Mostrar letra',
    hideLyrics: 'Ocultar letra',
    showLyricsAria: 'Mostrar letra da música',
    hideLyricsAria: 'Ocultar letra da música',
    previous: 'Anterior',
    previousAria: 'Música anterior',
    next: 'Próxima',
    nextAria: 'Próxima música',
    volumeAria: 'Volume: {volume}%',

    // Lyrics
    lyricsHeader: 'Letra',
    lyricsLoading: 'Carregando letra...',
    syncOn: 'Sync On',
    syncOff: 'Sync Off',
    disableAutoScroll: 'Desativar rolagem automática',
    enableAutoScroll: 'Ativar rolagem automática',
    lyricsNotFound: 'Letra não encontrada',
    lyricsFailed: 'Não foi possível carregar a letra. Feche e abra o painel para tentar de novo.',
    jumpToLyric: 'Ir para este trecho',

    // Up Next
    upNext: 'A seguir',
    viewQueue: 'Ver fila de reprodução',
    playThisTrack: 'Tocar esta música',

    // Browser Nav
    navBack: 'Voltar',
    navBackAria: 'Voltar no histórico',
    navForward: 'Avançar',
    navForwardAria: 'Avançar no histórico',

    // Playlists Menu
    playlists: 'Playlists',
    showPlaylistsAria: 'Mostrar playlists',
    noPlaylistsFound: 'Nenhuma playlist encontrada',
    viewFullLibrary: 'Ver biblioteca completa',

    // Sessions
    sessionPromptTitle: 'Você já tem uma sessão em andamento',
    sessionPromptQuestion: 'O que deseja fazer com o novo link?',
    sessionNowPlaying: 'está tocando agora.',
    sessionPlayNext: 'Tocar a seguir nesta sessão',
    sessionOpenNew: 'Abrir em nova sessão',
    sessionReplace: 'Substituir sessão atual',
    sessionCancel: 'Cancelar',
    queueFailed: 'Não foi possível colocar na fila — abra o link em uma sessão',
    sessionsTitle: 'Sessões',
    sessionsMenuAria: 'Sessões abertas',
    sessionSwitchAria: 'Ir para a sessão',
    sessionCloseAria: 'Encerrar sessão',
    sessionCreateAria: 'Abrir nova sessão',
    sessionNew: 'Nova sessão',
    sessionCurrent: 'atual',
    playNextTrackToast: 'A música será tocada em seguida',
    playNextPlaylistToast: 'A playlist será tocada em seguida',

    // Error Boundary
    errorTitle: 'Ocorreu um erro',
    errorDescription: 'Não foi possível carregar o modo de foco',
    close: 'Fechar',

    // PIX Donation
    pixOpenTitle: 'Apoie o projeto',
    pixOpenAria: 'Abrir modal de doação PIX',
    pixCloseAria: 'Fechar modal de doação',
    pixTitle: 'Me pague um café ☕',
    pixDescription: 'Escaneie o QR Code ou copie o código PIX',
    pixCodeLabel: 'Código PIX Copia e Cola',
    pixCopyAria: 'Copiar código PIX',
    pixCopy: 'Copiar',
    pixCopied: '✓ Copiado!',
    pixThanks: 'Obrigado pelo apoio! 🎵',

    // YTMHealth
    ytmChangedWarning: '[Focus Mode for YouTube Music] O YouTube Music mudou: "{selector}" ({name}) não foi encontrado. Recursos que dependem dele podem não funcionar.',

    // Options Page
    optionsPageTitle: 'Focus Mode for YouTube Music · Opções',
    optionsSubtitle: 'Opções da extensão',
    optionsSectionFocus: 'Modo foco',
    optionsAutoOpenLabel: 'Abrir quando a música começar',
    optionsAutoOpenDesc: 'O modo foco abre sozinho na primeira música de cada janela do YouTube Music.',
    optionsShortcutLabel: 'Atalho de teclado',
    optionsShortcutDesc: 'Abre e fecha o modo foco de qualquer janela do navegador.',
    optionsShortcutNone: 'Sem atalho',
    optionsShortcutChange: 'Alterar',
    optionsFirefoxShortcutHint: 'No Firefox, troque o atalho em about:addons → engrenagem → Gerenciar atalhos.',
    optionsSectionYtm: 'YouTube Music',
    optionsCollapseSidebarLabel: 'Manter o menu lateral recolhido',
    optionsCollapseSidebarDesc: 'As playlists ficam no botão da extensão. Desligado, o menu e o botão ☰ voltam ao normal.',
    optionsTintLabel: 'Usar a cor da capa no YouTube Music',
    optionsTintDesc: 'Pinta a barra de progresso, o botão de play e o título da música com a cor da capa.',
    optionsSectionSessions: 'Sessões',
    optionsReopenLabel: 'Reabrir ao iniciar o navegador',
    optionsReopenDesc: 'Abre a última música da sessão ativa, pausada no ponto em que parou. Se o Ctrl+Shift+T trouxer a mesma janela, a cópia é descartada.',
    optionsSectionLanguage: 'Idioma',
    optionsLanguageLabel: 'Idioma da interface',
    optionsLanguageDesc: 'Escolha o idioma do modo foco, dos menus e das opções.',
    optionsLanguageAuto: 'Automático (navegador)',
    optionsLanguageEn: 'English',
    optionsLanguagePtBR: 'Português (Brasil)',
    optionsFooter: 'As alterações são salvas na hora e valem para todas as janelas.',
};
