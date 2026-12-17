export type ReloadShortcutEvent = Pick<
    KeyboardEvent,
    'key' | 'ctrlKey' | 'metaKey' | 'altKey' | 'shiftKey'
>;

/**
 * Returns true for standard reload shortcuts (F5, Ctrl+R, Cmd+R) while
 * leaving hard reloads (Ctrl+Shift+R, Shift+F5) and modified F5 untouched.
 */
export const isReloadShortcut = (event: ReloadShortcutEvent): boolean => {
    const key = event.key.toLowerCase();

    if (key === 'f5') {
        return !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey;
    }

    if (key === 'r') {
        return (event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
    }

    return false;
};
