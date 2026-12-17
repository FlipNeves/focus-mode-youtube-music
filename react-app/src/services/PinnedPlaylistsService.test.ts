import { describe, it, expect, vi, afterEach } from 'vitest';
import { createChromeMock } from '../background/chromeMock';
import {
    getPlaylistKey,
    loadPinnedPlaylists,
    savePinnedPlaylists,
    sortPlaylistsWithPins,
    togglePinKey,
} from './PinnedPlaylistsService';

describe('PinnedPlaylistsService helpers', () => {
    it('ordena playlists fixadas no topo preservando a ordem relativa', () => {
        const items = [
            { title: 'Rock', href: '/playlist?list=1' },
            { title: 'Jazz', href: '/playlist?list=2' },
            { title: 'MPB', href: '/playlist?list=3' },
        ];
        const sorted = sortPlaylistsWithPins(items, new Set(['/playlist?list=3', '/playlist?list=1']));
        expect(sorted.map((p) => p.title)).toEqual(['Rock', 'MPB', 'Jazz']);
    });

    it('alterna chave de fixação e gera chave usando href ou title', () => {
        expect(getPlaylistKey({ title: 'Nova', href: null })).toBe('Nova');
        expect(togglePinKey(['a'], 'b')).toEqual(['a', 'b']);
        expect(togglePinKey(['a', 'b'], 'a')).toEqual(['b']);
    });
});

describe('PinnedPlaylistsService storage', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('salva e carrega playlists fixadas no chrome.storage.local', async () => {
        const mock = createChromeMock();
        vi.stubGlobal('chrome', mock.chrome);

        await savePinnedPlaylists(['/playlist?list=PL1']);
        await expect(loadPinnedPlaylists()).resolves.toEqual(['/playlist?list=PL1']);
    });
});
