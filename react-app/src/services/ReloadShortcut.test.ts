import { describe, expect, it } from 'vitest';
import { isReloadShortcut } from './ReloadShortcut';

const makeEvent = (overrides: Partial<Parameters<typeof isReloadShortcut>[0]> = {}) => ({
    key: '',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...overrides,
});

describe('isReloadShortcut', () => {
    it('aceita F5, Ctrl+R e Cmd+R', () => {
        expect(isReloadShortcut(makeEvent({ key: 'F5' }))).toBe(true);
        expect(isReloadShortcut(makeEvent({ key: 'r', ctrlKey: true }))).toBe(true);
        expect(isReloadShortcut(makeEvent({ key: 'R', ctrlKey: true }))).toBe(true);
        expect(isReloadShortcut(makeEvent({ key: 'r', metaKey: true }))).toBe(true);
    });

    it('ignora hard reload (Ctrl+Shift+R, Shift+F5) e teclas comuns', () => {
        expect(isReloadShortcut(makeEvent({ key: 'r', ctrlKey: true, shiftKey: true }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'r', metaKey: true, shiftKey: true }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'F5', shiftKey: true }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'F5', ctrlKey: true }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'F5', altKey: true }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'r' }))).toBe(false);
        expect(isReloadShortcut(makeEvent({ key: 'r', altKey: true }))).toBe(false);
    });
});
