import { describe, expect, it } from 'vitest';
import { classifyShelfTitle, isDeclutterablePath, shouldHideShelf } from './ShelfFilterService';

describe('ShelfFilterService', () => {
    it('classifica prateleiras de Shorts e Samples em PT-BR e EN', () => {
        expect(classifyShelfTitle('Tocou no Shorts')).toBe('shorts');
        expect(classifyShelfTitle('Heard on Shorts')).toBe('shorts');
        expect(classifyShelfTitle('Vídeos curtos para você')).toBe('shorts');
        expect(classifyShelfTitle('Short videos')).toBe('shorts');
        expect(classifyShelfTitle('Samples')).toBe('shorts');
    });

    it('classifica prateleiras de Podcasts e Episódios', () => {
        expect(classifyShelfTitle('Podcasts para você')).toBe('podcasts');
        expect(classifyShelfTitle('Episódios para você')).toBe('podcasts');
        expect(classifyShelfTitle('Episodes for you')).toBe('podcasts');
        expect(classifyShelfTitle('Shows for you')).toBe('podcasts');
    });

    it('não classifica prateleiras normais de música', () => {
        expect(classifyShelfTitle('Escolha rápida')).toBeNull();
        expect(classifyShelfTitle('Ouvir novamente')).toBeNull();
        expect(classifyShelfTitle('Quick picks')).toBeNull();
        expect(classifyShelfTitle('Álbum em destaque')).toBeNull();
    });

    it('restringe a limpeza às páginas de feed (Home e Explorar)', () => {
        expect(isDeclutterablePath('/')).toBe(true);
        expect(isDeclutterablePath('')).toBe(true);
        expect(isDeclutterablePath('/explore')).toBe(true);
        expect(isDeclutterablePath('/explore/moods_and_genres')).toBe(true);
        expect(isDeclutterablePath('/search')).toBe(false);
        expect(isDeclutterablePath('/playlist')).toBe(false);
        expect(isDeclutterablePath('/library')).toBe(false);
    });

    it('respeita as preferências cleanHome e hidePodcasts em shouldHideShelf', () => {
        expect(shouldHideShelf('Tocou no Shorts', false, { cleanHome: true, hidePodcasts: false })).toBe(true);
        expect(shouldHideShelf('Tocou no Shorts', false, { cleanHome: false, hidePodcasts: false })).toBe(false);
        expect(shouldHideShelf('Ouvir novamente', true, { cleanHome: true, hidePodcasts: false })).toBe(true);
        expect(shouldHideShelf('Podcasts para você', false, { cleanHome: true, hidePodcasts: false })).toBe(false);
        expect(shouldHideShelf('Podcasts para você', false, { cleanHome: false, hidePodcasts: true })).toBe(true);
    });
});
