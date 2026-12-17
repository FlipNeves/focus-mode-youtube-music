/// <reference types="node" />
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';

const INTERCEPTOR_PATH = resolve(__dirname, '../../public/interceptor.js');
const INTERCEPTOR_SOURCE = readFileSync(INTERCEPTOR_PATH, 'utf8');

interface MockQueueItem {
    tagName: string;
    nodeType: number;
    data?: Record<string, unknown>;
    __data?: { data?: Record<string, unknown> };
    attributes: Record<string, string>;
    hasAttribute: (name: string) => boolean;
    getAttribute: (name: string) => string | null;
    querySelector: (selector: string) => null;
}

const makeQueueItem = (
    videoId: string,
    options: { selected?: boolean; playState?: string; wrapperCounterpart?: boolean } = {}
): MockQueueItem => {
    const attrs: Record<string, string> = {};
    if (options.selected) attrs.selected = '';
    if (options.playState) attrs['play-button-state'] = options.playState;

    const data = options.wrapperCounterpart
        ? { primaryRenderer: { playlistPanelVideoRenderer: { videoId } } }
        : { videoId };

    return {
        tagName: 'YTMUSIC-PLAYER-QUEUE-ITEM',
        nodeType: 1,
        data,
        attributes: attrs,
        hasAttribute: (name: string) => Object.prototype.hasOwnProperty.call(attrs, name),
        getAttribute: (name: string) => (Object.prototype.hasOwnProperty.call(attrs, name) ? attrs[name] : null),
        querySelector: () => null,
    };
};

interface HarnessOptions {
    initialQueue?: MockQueueItem[];
    hasMenuItemCustomElement?: boolean;
    initialScrollY?: number;
    initialPathname?: string;
    initialSearch?: string;
    onMenuItemClick?: (endpoint: unknown) => void;
    onResolveCommand?: (endpoint: unknown) => void;
}

const createInterceptorHarness = (options: HarnessOptions = {}) => {
    const queueItems: MockQueueItem[] = [...(options.initialQueue ?? [])];
    const windowListeners = new Map<string, Set<(event: unknown) => void>>();
    const results: Array<{ type: string; requestId: string; ok: boolean }> = [];
    const menuClicks: unknown[] = [];
    const createdMenuItems: Array<Record<string, unknown>> = [];
    const resolveCalls: unknown[] = [];
    const scrollToCalls: Array<{ x: number; y: number }> = [];

    const mutationObservers: Array<{
        target: unknown;
        callback: (mutations: Array<Record<string, unknown>>) => void;
    }> = [];

    class MockMutationObserver {
        private callback: (mutations: Array<Record<string, unknown>>) => void;
        constructor(callback: (mutations: Array<Record<string, unknown>>) => void) {
            this.callback = callback;
        }
        observe(target: unknown) {
            mutationObservers.push({ target, callback: this.callback });
        }
        disconnect() {
            // noop
        }
    }

    const queueEl = {
        querySelectorAll: (selector: string) => (selector === 'ytmusic-player-queue-item' ? queueItems : []),
        querySelector: () => null,
    };
    const popupEl = {
        textContent: '',
    };
    const appEl = {
        appendChild: () => undefined,
        resolveCommand: (endpoint: unknown) => {
            resolveCalls.push(endpoint);
            options.onResolveCommand?.(endpoint);
        },
    };

    const fakeDocument = {
        documentElement: {},
        querySelector: (selector: string) => {
            if (selector === 'ytmusic-app') return appEl;
            if (selector === 'ytmusic-player-queue') return queueEl;
            if (selector === 'ytmusic-popup-container') return popupEl;
            return null;
        },
        querySelectorAll: (selector: string) => {
            if (selector === 'ytmusic-player-queue-item') return queueItems;
            return [];
        },
        getElementById: () => null,
        createElement: (tag: string) => {
            const attributes: Record<string, string> = {};
            const el: Record<string, unknown> = {
                tagName: tag.toUpperCase(),
                style: {},
                attributes,
                tabIndex: 0,
                data: null,
                setAttribute: (name: string, value: string) => {
                    attributes[name] = value;
                },
                click: () => {
                    const data = el.data as { serviceEndpoint?: unknown } | null;
                    menuClicks.push(data?.serviceEndpoint);
                    options.onMenuItemClick?.(data?.serviceEndpoint);
                },
                remove: () => undefined,
            };
            if (tag === 'ytmusic-menu-service-item-renderer') {
                createdMenuItems.push(el);
            }
            return el;
        },
    };

    const fakeLocation = {
        origin: 'https://music.youtube.com',
        pathname: options.initialPathname ?? '/playlist',
        search: options.initialSearch ?? '?list=OLAK5uy_test',
    };

    const fakeWindow: Record<string, unknown> = {
        location: fakeLocation,
        scrollY: options.initialScrollY ?? 0,
        scrollTo: (x: number, y: number) => {
            scrollToCalls.push({ x, y });
            fakeWindow.scrollY = y;
        },
        addEventListener: (type: string, fn: (event: unknown) => void) => {
            const set = windowListeners.get(type) ?? new Set();
            set.add(fn);
            windowListeners.set(type, set);
        },
        removeEventListener: (type: string, fn: (event: unknown) => void) => {
            windowListeners.get(type)?.delete(fn);
        },
        postMessage: (data: Record<string, unknown>) => {
            if (data.type === 'YTM_PLAY_NEXT_RESULT') {
                results.push(data as { type: string; requestId: string; ok: boolean });
            }
        },
    };

    const sandbox: Record<string, unknown> = {
        window: fakeWindow,
        document: fakeDocument,
        navigator: { language: 'pt-BR' },
        customElements: {
            get: (name: string) =>
                name === 'ytmusic-menu-service-item-renderer' && options.hasMenuItemCustomElement !== false
                    ? function MockMenuItem() {}
                    : undefined,
        },
        MutationObserver: MockMutationObserver,
        URL,
        WeakMap,
        Map,
        Set,
        Array,
        Object,
        Promise,
        setTimeout,
        clearTimeout,
        console,
    };

    vm.runInNewContext(INTERCEPTOR_SOURCE, sandbox);

    const dispatchWindowEvent = (type: string, event: unknown = {}) => {
        windowListeners.get(type)?.forEach((fn) => fn(event));
    };

    const dispatchPlayNext = (requestId: string, videoId: string, toastText?: string) => {
        const event = {
            source: fakeWindow,
            data: {
                type: 'YTM_PLAY_NEXT',
                requestId,
                videoId,
                playlistId: null,
                toastText: toastText ?? 'A música será tocada em seguida',
            },
        };
        dispatchWindowEvent('message', event);
    };

    const emitToast = (text: string) => {
        popupEl.textContent = text;
        mutationObservers
            .filter((o) => o.target === popupEl)
            .forEach((o) =>
                o.callback([
                    {
                        type: 'childList',
                        addedNodes: [{ nodeType: 1, textContent: text }],
                    },
                ])
            );
    };

    return {
        queueItems,
        results,
        menuClicks,
        createdMenuItems,
        resolveCalls,
        scrollToCalls,
        fakeWindow,
        fakeLocation,
        dispatchWindowEvent,
        dispatchPlayNext,
        emitToast,
    };
};

describe('interceptor.js playNext', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('não executa resolveCommand quando runFromMenuItem insere música após counterpart', async () => {
        const queue: MockQueueItem[] = [
            makeQueueItem('CURRENT_AUDIO', { selected: true }),
            makeQueueItem('CURRENT_VIDEO'),
            makeQueueItem('EXISTING_NEXT'),
        ];

        const harness = createInterceptorHarness({
            initialQueue: queue,
            onMenuItemClick: () => {
                // YTM insere áudio + vídeo counterpart após o counterpart da faixa atual (índices 2 e 3)
                harness.queueItems.splice(2, 0, makeQueueItem('NEW_TRACK'), makeQueueItem('NEW_TRACK_VID'));
            },
        });

        harness.dispatchPlayNext('req-1', 'NEW_TRACK');
        await vi.advanceTimersByTimeAsync(1000);

        expect(harness.menuClicks).toHaveLength(1);
        expect(harness.resolveCalls).toHaveLength(0);
        expect(harness.results).toEqual([{ type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-1', ok: true }]);
    });

    it('não duplica quando YTM troca ID de vídeo por counterpart de áudio na fila', async () => {
        const queue: MockQueueItem[] = [makeQueueItem('CURRENT', { selected: true })];

        const harness = createInterceptorHarness({
            initialQueue: queue,
            onMenuItemClick: () => {
                harness.queueItems.push(makeQueueItem('AUDIO_COUNTERPART_ID', { wrapperCounterpart: true }));
            },
        });

        harness.dispatchPlayNext('req-2', 'VIDEO_ID_REQUESTED');
        await vi.advanceTimersByTimeAsync(1000);

        expect(harness.menuClicks).toHaveLength(1);
        expect(harness.resolveCalls).toHaveLength(0);
        expect(harness.results).toEqual([{ type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-2', ok: true }]);
    });

    it('confirma pelo toast quando a fila DOM ainda está vazia', async () => {
        const harness = createInterceptorHarness({
            initialQueue: [],
            onMenuItemClick: () => {
                harness.emitToast('A música será tocada em seguida');
            },
        });

        harness.dispatchPlayNext('req-3', 'TRACK_TOAST', 'A música será tocada em seguida');
        await vi.advanceTimersByTimeAsync(500);

        expect(harness.menuClicks).toHaveLength(1);
        expect(harness.resolveCalls).toHaveLength(0);
        expect(harness.results).toEqual([{ type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-3', ok: true }]);
    });

    it('usa resolveCommand como fallback quando ytmusic-menu-service-item-renderer não está disponível', async () => {
        const queue: MockQueueItem[] = [makeQueueItem('CURRENT', { selected: true })];

        const harness = createInterceptorHarness({
            initialQueue: queue,
            hasMenuItemCustomElement: false,
            onResolveCommand: () => {
                harness.queueItems.push(makeQueueItem('FALLBACK_TRACK'));
            },
        });

        harness.dispatchPlayNext('req-4', 'FALLBACK_TRACK');
        await vi.advanceTimersByTimeAsync(500);

        expect(harness.menuClicks).toHaveLength(0);
        expect(harness.resolveCalls).toHaveLength(1);
        expect(harness.results).toEqual([{ type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-4', ok: true }]);
    });

    it('deduplica chamadas YTM_PLAY_NEXT concorrentes para o mesmo videoId', async () => {
        const queue: MockQueueItem[] = [makeQueueItem('CURRENT', { selected: true })];

        const harness = createInterceptorHarness({
            initialQueue: queue,
            onMenuItemClick: () => {
                harness.queueItems.push(makeQueueItem('SAME_TRACK'));
            },
        });

        harness.dispatchPlayNext('req-a', 'SAME_TRACK');
        harness.dispatchPlayNext('req-b', 'SAME_TRACK');
        await vi.advanceTimersByTimeAsync(500);

        expect(harness.menuClicks).toHaveLength(1);
        expect(harness.resolveCalls).toHaveLength(0);
        expect(harness.results).toEqual([
            { type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-a', ok: true },
            { type: 'YTM_PLAY_NEXT_RESULT', requestId: 'req-b', ok: true },
        ]);
    });

    it('cria item temporário off-flow e restaura scroll se saltar para o topo na mesma URL', async () => {
        const queue: MockQueueItem[] = [makeQueueItem('CURRENT', { selected: true })];

        const harness = createInterceptorHarness({
            initialQueue: queue,
            initialScrollY: 640,
            onMenuItemClick: () => {
                harness.fakeWindow.scrollY = 0;
                harness.dispatchWindowEvent('scroll');
                harness.queueItems.push(makeQueueItem('ALBUM_TRACK'));
            },
        });

        harness.dispatchPlayNext('req-scroll-restore', 'ALBUM_TRACK');
        await vi.advanceTimersByTimeAsync(500);

        const item = harness.createdMenuItems[0];
        expect(item.tabIndex).toBe(-1);
        expect((item.attributes as Record<string, string>)['aria-hidden']).toBe('true');
        expect((item.style as Record<string, string>).position).toBe('fixed');
        expect((item.style as Record<string, string>).display).toBe('none');
        expect(harness.scrollToCalls).toEqual([{ x: 0, y: 640 }]);
        expect(harness.fakeWindow.scrollY).toBe(640);
    });

    it('não restaura scroll quando o usuário rolou manualmente ou mudou de URL', async () => {
        const queue: MockQueueItem[] = [makeQueueItem('CURRENT', { selected: true })];

        const userScrollHarness = createInterceptorHarness({
            initialQueue: queue,
            initialScrollY: 640,
            onMenuItemClick: () => {
                userScrollHarness.dispatchWindowEvent('wheel');
                userScrollHarness.fakeWindow.scrollY = 0;
                userScrollHarness.dispatchWindowEvent('scroll');
                userScrollHarness.queueItems.push(makeQueueItem('TRACK_1'));
            },
        });

        userScrollHarness.dispatchPlayNext('req-user-scroll', 'TRACK_1');
        await vi.advanceTimersByTimeAsync(500);
        expect(userScrollHarness.scrollToCalls).toHaveLength(0);

        const urlChangeHarness = createInterceptorHarness({
            initialQueue: [makeQueueItem('CURRENT', { selected: true })],
            initialScrollY: 640,
            onMenuItemClick: () => {
                urlChangeHarness.fakeLocation.pathname = '/watch';
                urlChangeHarness.fakeLocation.search = '?v=abc';
                urlChangeHarness.fakeWindow.scrollY = 0;
                urlChangeHarness.dispatchWindowEvent('scroll');
                urlChangeHarness.queueItems.push(makeQueueItem('TRACK_2'));
            },
        });

        urlChangeHarness.dispatchPlayNext('req-url-change', 'TRACK_2');
        await vi.advanceTimersByTimeAsync(500);
        expect(urlChangeHarness.scrollToCalls).toHaveLength(0);
    });
});
