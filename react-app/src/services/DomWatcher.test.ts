import { afterEach, describe, expect, it, vi } from 'vitest';
import { watchDom } from './DomWatcher';

describe('DomWatcher', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('captura erro síncrono na execução inicial sem quebrar o chamador e remove o observer ao cancelar', () => {
        const disconnect = vi.fn();
        const observe = vi.fn();
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        class MockMutationObserver {
            observe = observe;
            disconnect = disconnect;
        }

        vi.stubGlobal('MutationObserver', MockMutationObserver);
        vi.stubGlobal('document', { documentElement: {} });

        const unsubscribe = watchDom(() => {
            throw new Error('insertBefore failure');
        });

        expect(observe).toHaveBeenCalledTimes(1);
        expect(errorSpy).toHaveBeenCalledWith(
            '[DomWatcher] Listener error:',
            expect.any(Error)
        );

        unsubscribe();
        expect(disconnect).toHaveBeenCalledTimes(1);
        errorSpy.mockRestore();
    });
});
