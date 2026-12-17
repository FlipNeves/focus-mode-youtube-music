import { describe, expect, it } from 'vitest';
import { formatRgbTriplet, isValidHeroImageSrc } from './useBrowseHeroColor';

describe('useBrowseHeroColor helpers', () => {
    it('valida URLs de capa do cabeçalho descartando placeholders', () => {
        expect(isValidHeroImageSrc('https://lh3.googleusercontent.com/cover=w544-h544')).toBe(true);
        expect(isValidHeroImageSrc('http://example.com/cover.jpg')).toBe(true);
        expect(isValidHeroImageSrc('//lh3.googleusercontent.com/cover')).toBe(true);

        expect(isValidHeroImageSrc('')).toBe(false);
        expect(isValidHeroImageSrc('   ')).toBe(false);
        expect(isValidHeroImageSrc(null)).toBe(false);
        expect(isValidHeroImageSrc(undefined)).toBe(false);
        expect(isValidHeroImageSrc('data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7')).toBe(false);
        expect(isValidHeroImageSrc('about:blank')).toBe(false);
    });

    it('formata RGB como tripla CSS para variáveis com transparência', () => {
        expect(formatRgbTriplet({ r: 120, g: 45, b: 210 })).toBe('120, 45, 210');
    });
});
