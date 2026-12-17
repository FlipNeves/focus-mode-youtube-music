import { normalizeSearchText } from './PlaylistFilterService';

export type ShelfCategory = 'shorts' | 'podcasts' | null;

const SHORTS_PATTERNS = [
    /\bshorts\b/,
    /\bvideos?\s+curtos?\b/,
    /\bshort\s+videos?\b/,
    /\bsamples?\b/,
];

const PODCAST_PATTERNS = [
    /\bpodcasts?\b/,
    /\bepisodios?\b/,
    /\bepisodes?\b/,
    /\bshows?\s+(for\s+you|para\s+voce)\b/,
];

/**
 * Só limpa prateleiras em feeds de descoberta (Home / Explorar) para não
 * esconder resultados legítimos na busca, biblioteca ou playlists do usuário.
 */
export const isDeclutterablePath = (pathname: string): boolean => {
    const clean = pathname.trim();
    return clean === '' || clean === '/' || clean.startsWith('/explore');
};

export const classifyShelfTitle = (title: string): ShelfCategory => {
    const normalized = normalizeSearchText(title);
    if (!normalized) return null;

    if (SHORTS_PATTERNS.some((pattern) => pattern.test(normalized))) {
        return 'shorts';
    }
    if (PODCAST_PATTERNS.some((pattern) => pattern.test(normalized))) {
        return 'podcasts';
    }
    return null;
};

export interface ShelfDeclutterOptions {
    cleanHome: boolean;
    hidePodcasts: boolean;
}

export const shouldHideShelf = (
    title: string,
    hasShortsLinks: boolean,
    options: ShelfDeclutterOptions
): boolean => {
    const category = classifyShelfTitle(title);

    if (options.cleanHome && (category === 'shorts' || hasShortsLinks)) {
        return true;
    }
    if (options.hidePodcasts && category === 'podcasts') {
        return true;
    }
    return false;
};
