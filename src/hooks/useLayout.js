import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export const TABLET_MIN = 700;
export const DESKTOP_MIN = 1100;
const MENU_WIDTH = { tablet: 76, desktop: 220 };
const LIST_WIDTH = 420;

// Space above a header on web: there is no status bar, only the cutout of a
// phone when the app is installed.
export const WEB_TOP = 'max(16px, calc(env(safe-area-inset-top, 0px) + 8px))';

// The panes of the window: menu | list | detail (docs/architecture/
// navigation-and-shell.md, Wide layout). On a tablet the detail covers the
// list. On a phone it covers the full window.
export function layoutFor(width, insetLeft = 0) {
  const kind =
    width >= DESKTOP_MIN ? 'desktop' : width >= TABLET_MIN ? 'tablet' : 'phone';
  const menuWidth = kind === 'phone' ? 0 : MENU_WIDTH[kind] + insetLeft;
  const listWidth = kind === 'desktop' ? LIST_WIDTH : width - menuWidth;
  const paneLeft = kind === 'desktop' ? menuWidth + listWidth : menuWidth;
  return {
    kind,
    wide: kind !== 'phone',
    menuWidth,
    listWidth,
    paneLeft,
    paneWidth: width - paneLeft,
  };
}

export function useLayout() {
  const { width } = useWindowDimensions();
  const { left } = useSafeAreaInsets();
  return useMemo(() => layoutFor(width, left), [width, left]);
}
