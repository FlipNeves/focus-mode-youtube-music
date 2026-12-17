import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createChromeMock } from '../background/chromeMock';
import type { SessionPromptRequest } from '../types/sessions';

const YTM_ORIGIN = 'https://music.youtube.com';

interface PostedMessage {
    data: Record<string, unknown>;
    origin: string;
}

const setupDomAndChrome = (initialLocal: Record<string, unknown> = {}, playing = true) => {
    const mock = createChromeMock(initialLocal);
    const postedMessages: PostedMessage[] = [];
    const sentRuntimeMessages: unknown[] = [];

    const runtimeObj = mock.chrome.runtime as Record<string, unknown>;
    runtimeObj.sendMessage = (
        message: unknown,
        callback?: (res: unknown) => void
    ) => {
        sentRuntimeMessages.push(message);
        callback?.({});
    };

    const listeners = new Set<(event: MessageEvent) => void>();
    const fakeWindow = {
        location: { origin: YTM_ORIGIN },
        postMessage: (data: Record<string, unknown>, origin: string) => {
            postedMessages.push({ data, origin });
            if (data.type === 'YTM_PLAY_NEXT') {
                const responseEvent = {
                    source: fakeWindow,
                    data: { type: 'YTM_PLAY_NEXT_RESULT', requestId: data.requestId, ok: true },
                } as unknown as MessageEvent;
                listeners.forEach((fn) => fn(responseEvent));
            }
        },
        addEventListener: (type: string, fn: (event: MessageEvent) => void) => {
            if (type === 'message') listeners.add(fn);
        },
        removeEventListener: (type: string, fn: (event: MessageEvent) => void) => {
            if (type === 'message') listeners.delete(fn);
        },
    };

    const fakeVideo = { paused: !playing };
    const fakeDocument = {
        querySelector: (selector: string) => {
            if (selector === 'video') return fakeVideo;
            if (selector === '.content-info-wrapper .title') return { textContent: 'Música Atual' };
            if (selector === '.content-info-wrapper .byline') return { textContent: 'Artista Atual • 2026' };
            return null;
        },
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
    };

    vi.stubGlobal('chrome', mock.chrome);
    vi.stubGlobal('window', fakeWindow);
    vi.stubGlobal('document', fakeDocument);

    return { mock, postedMessages, sentRuntimeMessages };
};

const flushAsync = async () => {
    await vi.advanceTimersByTimeAsync(20);
};

describe('SessionService - incoming link behavior', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.resetModules();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('enfileira automaticamente sem abrir pop-up quando incomingLinkAction é "queue" no storage (mesmo sem preload)', async () => {
        const { mock, postedMessages } = setupDomAndChrome({
            fmpPreferences: { incomingLinkAction: 'queue' },
        });

        const { sessionService } = await import('./SessionService');
        const prompts: (SessionPromptRequest | null)[] = [];
        sessionService.init();
        sessionService.subscribe((req) => prompts.push(req));

        mock.chrome.runtime.onMessage.fire(
            { type: 'SESSION_INCOMING_LINK', url: `${YTM_ORIGIN}/watch?v=song123` },
            {},
            () => undefined
        );
        await flushAsync();

        expect(prompts.filter(Boolean)).toHaveLength(0);
        const playNextMsgs = postedMessages.filter((m) => m.data.type === 'YTM_PLAY_NEXT');
        expect(playNextMsgs).toHaveLength(1);
        expect(playNextMsgs[0].data.videoId).toBe('song123');
    });

    it('usa action hint "queue" quando o storage ainda está no padrão', async () => {
        const { mock, postedMessages } = setupDomAndChrome({});

        const { sessionService } = await import('./SessionService');
        const prompts: (SessionPromptRequest | null)[] = [];
        sessionService.init();
        sessionService.subscribe((req) => prompts.push(req));

        mock.chrome.runtime.onMessage.fire(
            { type: 'SESSION_INCOMING_LINK', url: `${YTM_ORIGIN}/watch?v=hint123`, action: 'queue' },
            {},
            () => undefined
        );
        await flushAsync();

        expect(prompts.filter(Boolean)).toHaveLength(0);
        const playNextMsgs = postedMessages.filter((m) => m.data.type === 'YTM_PLAY_NEXT');
        expect(playNextMsgs).toHaveLength(1);
        expect(playNextMsgs[0].data.videoId).toBe('hint123');
    });

    it('abre pop-up quando "ask" e dispara YTM_PLAY_NEXT apenas uma vez ao clicar "Tocar a seguir"', async () => {
        const { mock, postedMessages } = setupDomAndChrome({
            fmpPreferences: { incomingLinkAction: 'ask' },
        });

        const { sessionService } = await import('./SessionService');
        let latestPrompt: SessionPromptRequest | null = null;
        sessionService.init();
        sessionService.subscribe((req) => {
            latestPrompt = req;
        });

        mock.chrome.runtime.onMessage.fire(
            { type: 'SESSION_INCOMING_LINK', url: `${YTM_ORIGIN}/watch?v=ask123`, action: 'ask' },
            {},
            () => undefined
        );
        await flushAsync();

        expect(latestPrompt).not.toBeNull();
        expect(latestPrompt!.canQueue).toBe(true);

        sessionService.resolvePrompt('queue');
        sessionService.resolvePrompt('queue');
        await flushAsync();

        expect(latestPrompt).toBeNull();
        const playNextMsgs = postedMessages.filter((m) => m.data.type === 'YTM_PLAY_NEXT');
        expect(playNextMsgs).toHaveLength(1);
        expect(playNextMsgs[0].data.videoId).toBe('ask123');
    });

    it('envia SESSION_DECISION sem pop-up para ações automáticas "new" e "replace"', async () => {
        const { mock, sentRuntimeMessages } = setupDomAndChrome({
            fmpPreferences: { incomingLinkAction: 'new' },
        });

        const { sessionService } = await import('./SessionService');
        const prompts: (SessionPromptRequest | null)[] = [];
        sessionService.init();
        sessionService.subscribe((req) => prompts.push(req));

        mock.chrome.runtime.onMessage.fire(
            { type: 'SESSION_INCOMING_LINK', url: `${YTM_ORIGIN}/watch?v=new123` },
            {},
            () => undefined
        );
        await flushAsync();

        expect(prompts.filter(Boolean)).toHaveLength(0);
        expect(sentRuntimeMessages).toContainEqual({
            type: 'SESSION_DECISION',
            url: `${YTM_ORIGIN}/watch?v=new123`,
            decision: 'new',
        });
    });

    it('ignora SESSION_INCOMING_LINK duplicado para a mesma URL dentro da janela de deduplicação', async () => {
        const { mock, postedMessages } = setupDomAndChrome({
            fmpPreferences: { incomingLinkAction: 'queue' },
        });

        const { sessionService } = await import('./SessionService');
        sessionService.init();

        const url = `${YTM_ORIGIN}/watch?v=dup123`;
        mock.chrome.runtime.onMessage.fire({ type: 'SESSION_INCOMING_LINK', url }, {}, () => undefined);
        mock.chrome.runtime.onMessage.fire({ type: 'SESSION_INCOMING_LINK', url }, {}, () => undefined);
        await flushAsync();

        const playNextMsgs = postedMessages.filter((m) => m.data.type === 'YTM_PLAY_NEXT');
        expect(playNextMsgs).toHaveLength(1);
    });

    it('cai no pop-up (canQueue: false) se ação é "queue" mas o link não é enfileirável', async () => {
        const { mock, postedMessages } = setupDomAndChrome({
            fmpPreferences: { incomingLinkAction: 'queue' },
        });

        const { sessionService } = await import('./SessionService');
        let latestPrompt: SessionPromptRequest | null = null;
        sessionService.init();
        sessionService.subscribe((req) => {
            latestPrompt = req;
        });

        mock.chrome.runtime.onMessage.fire(
            { type: 'SESSION_INCOMING_LINK', url: `${YTM_ORIGIN}/browse/MPREb_123` },
            {},
            () => undefined
        );
        await flushAsync();

        expect(latestPrompt).not.toBeNull();
        expect(latestPrompt!.canQueue).toBe(false);
        expect(postedMessages.filter((m) => m.data.type === 'YTM_PLAY_NEXT')).toHaveLength(0);
    });
});
