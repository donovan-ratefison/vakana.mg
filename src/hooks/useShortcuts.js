import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

// 'new', 'search', 'back' or null. A sheet closes itself on Escape
// (react-native-web Modal), so an open sheet stops all the shortcuts.
export function shortcutFor(event, sheetOpen) {
  if (sheetOpen || event.defaultPrevented || event.isComposing) return null;
  if (event.ctrlKey || event.metaKey || event.altKey) return null;
  if (event.key === 'Escape') return 'back';
  if (event.repeat || event.target?.closest?.('input, textarea, select, [contenteditable="true"]')) {
    return null;
  }
  if (event.key === 'n' || event.key === 'N') return 'new';
  return event.key === '/' ? 'search' : null;
}

// Web only. `handlers`: { new, search, back }, or null for no shortcuts.
export function useShortcuts(handlers) {
  const ref = useRef(handlers);
  ref.current = handlers;
  useEffect(() => {
    if (Platform.OS !== 'web') return undefined;
    // keydown: the sheet closes on keyup, so it is still here to be found.
    const onKeyDown = (event) => {
      if (!ref.current) return;
      const sheetOpen = document.querySelector('[role="dialog"]') != null;
      const name = shortcutFor(event, sheetOpen);
      if (!name) return;
      event.preventDefault(); // the letter must not go in the new field
      ref.current[name]();
    };
    // Capture: a text field of react-native-web stops the event, and Escape
    // must work there too.
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, []);
}
