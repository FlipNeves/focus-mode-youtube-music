import { useCallback, useEffect, useRef, useState } from 'react';

interface DocumentPictureInPictureApi {
    requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
    window: Window | null;
}

const getPiPApi = (): DocumentPictureInPictureApi | undefined =>
    (window as unknown as { documentPictureInPicture?: DocumentPictureInPictureApi }).documentPictureInPicture;

export const isDocumentPiPSupported = (): boolean =>
    typeof window !== 'undefined' && typeof getPiPApi()?.requestWindow === 'function';

/** Helpers de módulo para evitar mutações diretas no objeto window dentro de hooks */
const initPiPDocument = (pipWin: Window, title: string, cssText: string): HTMLElement => {
    pipWin.document.title = title;
    const style = pipWin.document.createElement('style');
    style.textContent = cssText;
    pipWin.document.head.appendChild(style);

    const container = pipWin.document.createElement('div');
    container.id = 'fmp-pip-root';
    pipWin.document.body.appendChild(container);
    return container;
};

const syncPiPThemeVars = (pipWin: Window, title: string) => {
    pipWin.document.title = title;
    const sourceStyle = getComputedStyle(document.documentElement);
    const accent = document.documentElement.style.getPropertyValue('--ytm-focus-accent')
        || sourceStyle.getPropertyValue('--ytm-focus-accent')
        || '#FF4D5E';
    const artUrl = document.documentElement.style.getPropertyValue('--ytm-album-art-url');

    pipWin.document.documentElement.style.setProperty('--ytm-focus-accent', accent.trim());
    if (artUrl) {
        pipWin.document.documentElement.style.setProperty('--ytm-album-art-url', artUrl);
    }
};

export const useDocumentPiP = (windowTitle: string, themeSyncKey: string) => {
    const [pipContainer, setPipContainer] = useState<HTMLElement | null>(null);
    const pipWindowRef = useRef<Window | null>(null);

    const closePiP = useCallback(() => {
        const win = pipWindowRef.current;
        pipWindowRef.current = null;
        setPipContainer(null);
        if (win && !win.closed) {
            win.close();
        }
    }, []);

    const openPiP = useCallback(async (title: string, cssText: string) => {
        const api = getPiPApi();
        if (!api) return;

        if (pipWindowRef.current && !pipWindowRef.current.closed) {
            pipWindowRef.current.focus();
            return;
        }

        try {
            const pipWin = await api.requestWindow({ width: 390, height: 228 });
            const container = initPiPDocument(pipWin, title, cssText);
            syncPiPThemeVars(pipWin, title);

            pipWin.addEventListener('pagehide', () => {
                pipWindowRef.current = null;
                setPipContainer(null);
            });

            pipWindowRef.current = pipWin;
            setPipContainer(container);
        } catch {
            pipWindowRef.current = null;
            setPipContainer(null);
        }
    }, []);

    useEffect(() => {
        const win = pipWindowRef.current;
        if (win && !win.closed) {
            syncPiPThemeVars(win, windowTitle);
        }
    }, [windowTitle, themeSyncKey]);

    useEffect(() => {
        return () => {
            const win = pipWindowRef.current;
            if (win && !win.closed) {
                win.close();
            }
        };
    }, []);

    return {
        isPiPOpen: !!pipContainer,
        pipContainer,
        openPiP,
        closePiP,
    };
};
