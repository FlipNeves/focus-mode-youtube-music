/**
 * PlaylistFilterService - Helpers puros de busca e extração de faixas em listas do YTM
 */

/** Remove acentos e normaliza para busca case-insensitive */
export const normalizeSearchText = (text: string): string =>
    text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();

export const matchesPlaylistQuery = (title: string, subtitle: string, query: string): boolean => {
    const needle = normalizeSearchText(query);
    if (!needle) return true;
    const haystack = `${normalizeSearchText(title)} ${normalizeSearchText(subtitle)}`;
    return haystack.includes(needle);
};

/** Extrai o videoId de um href relativo ("watch?v=...") ou absoluto */
export const extractVideoIdFromHref = (href: string | null | undefined): string | null => {
    if (!href) return null;
    try {
        const parsed = new URL(href, 'https://music.youtube.com');
        if (!parsed.pathname.endsWith('/watch')) return null;
        return parsed.searchParams.get('v') || null;
    } catch {
        return null;
    }
};

/** Extrai o playlistId de links de playlist ("playlist?list=...", "watch?...&list=..." ou "/browse/VL...") */
export const extractPlaylistIdFromHref = (href: string | null | undefined): string | null => {
    if (!href) return null;
    try {
        const parsed = new URL(href, 'https://music.youtube.com');
        const listParam = parsed.searchParams.get('list');
        if (listParam) return listParam;
        const browseMatch = parsed.pathname.match(/\/browse\/VL([^/]+)/);
        return browseMatch?.[1] || null;
    } catch {
        return null;
    }
};
