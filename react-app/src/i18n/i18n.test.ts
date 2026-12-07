import { describe, it, expect, beforeEach } from 'vitest';
import { en } from './en';
import { ptBR } from './ptBR';
import { resolveLocale, setActiveLocale, getActiveLocale, t } from './index';

describe('i18n dictionaries', () => {
    it('mantém paridade exata de chaves entre en e ptBR sem valores vazios', () => {
        expect(Object.keys(ptBR).sort()).toEqual(Object.keys(en).sort());
        for (const value of Object.values(en)) {
            expect(value.trim().length).toBeGreaterThan(0);
        }
        for (const value of Object.values(ptBR)) {
            expect(value.trim().length).toBeGreaterThan(0);
        }
    });
});

describe('resolveLocale', () => {
    it('mapeia variantes de português para pt-BR e demais idiomas para en', () => {
        expect(resolveLocale('auto', 'pt-BR')).toBe('pt-BR');
        expect(resolveLocale('auto', 'pt')).toBe('pt-BR');
        expect(resolveLocale('auto', 'pt-PT')).toBe('pt-BR');
        expect(resolveLocale('auto', 'en-US')).toBe('en');
        expect(resolveLocale('auto', 'fr-FR')).toBe('en');
        expect(resolveLocale('auto', 'es')).toBe('en');
    });

    it('respeita escolha explícita independente do navegador', () => {
        expect(resolveLocale('en', 'pt-BR')).toBe('en');
        expect(resolveLocale('pt-BR', 'en-US')).toBe('pt-BR');
    });
});

describe('t', () => {
    beforeEach(() => {
        setActiveLocale('en');
    });

    it('interpola parâmetros no idioma ativo', () => {
        expect(getActiveLocale()).toBe('en');
        expect(t('volumeAria', { volume: 75 })).toBe('Volume: 75%');
        expect(t('progressValueText', { current: '1:10', total: '3:45' })).toBe('1:10 of 3:45');

        setActiveLocale('pt-BR');
        expect(t('progressValueText', { current: '1:10', total: '3:45' })).toBe('1:10 de 3:45');
        expect(t('albumArtAlt', { title: 'Tempo' })).toBe('Capa do álbum: Tempo');
    });
});
