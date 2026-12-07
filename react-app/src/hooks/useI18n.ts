import { useCallback, useEffect } from 'react';
import { resolveLocale, setActiveLocale, translate, type Locale, type MessageKey } from '../i18n';
import { usePreferences } from './usePreferences';

/**
 * Hook reativo de internacionalização: acompanha a preferência `language`
 * (inclusive mudanças vindas da página de opções em outra aba) e re-renderiza
 * o componente imediatamente quando o idioma muda.
 */
export const useI18n = () => {
    const { preferences } = usePreferences();
    const locale: Locale = resolveLocale(preferences.language);

    useEffect(() => {
        setActiveLocale(preferences.language);
    }, [preferences.language]);

    const t = useCallback(
        (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params),
        [locale]
    );

    return {
        t,
        locale,
        isPortuguese: locale === 'pt-BR',
    };
};
