import { describe, it, expect } from 'vitest';
import {
    extractPlaylistIdFromHref,
    extractVideoIdFromHref,
    matchesPlaylistQuery,
    normalizeSearchText,
} from './PlaylistFilterService';

describe('PlaylistFilterService', () => {
    it('normaliza acentos e maiúsculas para busca', () => {
        expect(normalizeSearchText('  Evidências Ao Vivo  ')).toBe('evidencias ao vivo');
        expect(matchesPlaylistQuery('Música Romântica', 'Chitãozinho', 'romantica')).toBe(true);
        expect(matchesPlaylistQuery('Música Romântica', 'Chitãozinho', 'chitao')).toBe(true);
        expect(matchesPlaylistQuery('Rock Clássico', 'Queen', 'samba')).toBe(false);
    });

    it('extrai videoId de hrefs relativos ou absolutos do YTM', () => {
        expect(extractVideoIdFromHref('watch?v=abc123&list=PL1')).toBe('abc123');
        expect(extractVideoIdFromHref('https://music.youtube.com/watch?v=xyz789')).toBe('xyz789');
        expect(extractVideoIdFromHref('playlist?list=PL1')).toBeNull();
        expect(extractVideoIdFromHref(null)).toBeNull();
    });

    it('extrai playlistId de hrefs de playlist, watch com lista e browse VL', () => {
        expect(extractPlaylistIdFromHref('playlist?list=PL_abc123')).toBe('PL_abc123');
        expect(extractPlaylistIdFromHref('watch?v=vid1&list=RDAMVM123')).toBe('RDAMVM123');
        expect(extractPlaylistIdFromHref('browse/VLPL_xyz789')).toBe('PL_xyz789');
        expect(extractPlaylistIdFromHref('/browse/VLLM')).toBe('LM');
        expect(extractPlaylistIdFromHref('browse/UCartist123')).toBeNull();
        expect(extractPlaylistIdFromHref(null)).toBeNull();
    });
});
