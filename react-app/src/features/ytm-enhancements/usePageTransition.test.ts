import { describe, it, expect } from 'vitest';
import { resolveBrowseTransition } from './usePageTransition';

describe('resolveBrowseTransition', () => {
    it('anima ao navegar para uma nova rota de browse', () => {
        expect(resolveBrowseTransition('/explore', '/playlist', '?list=OLAK5uy_album1')).toEqual({
            shouldAnimate: true,
            nextBrowseRoute: '/playlist?list=OLAK5uy_album1',
        });
    });

    it('não anima e preserva a última rota de browse ao abrir /watch', () => {
        expect(resolveBrowseTransition('/playlist?list=OLAK5uy_album1', '/watch', '?v=track1')).toEqual({
            shouldAnimate: false,
            nextBrowseRoute: '/playlist?list=OLAK5uy_album1',
        });
    });

    it('não reanima ao retornar de /watch para o mesmo álbum', () => {
        const afterWatch = resolveBrowseTransition('/playlist?list=OLAK5uy_album1', '/watch', '?v=track1');
        expect(resolveBrowseTransition(afterWatch.nextBrowseRoute, '/playlist', '?list=OLAK5uy_album1')).toEqual({
            shouldAnimate: false,
            nextBrowseRoute: '/playlist?list=OLAK5uy_album1',
        });
    });

    it('não anima quando a rota de browse permanece igual', () => {
        expect(resolveBrowseTransition('/playlist?list=OLAK5uy_album1', '/playlist', '?list=OLAK5uy_album1')).toEqual({
            shouldAnimate: false,
            nextBrowseRoute: '/playlist?list=OLAK5uy_album1',
        });
    });
});
