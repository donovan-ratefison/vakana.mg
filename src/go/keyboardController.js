// Expo Go replacement for react-native-keyboard-controller (wired in
// metro.config.js). It has only what App.js and hooks/useKeyboardHeight.js use.
import { Keyboard, Platform } from 'react-native';
import { initialWindowMetrics } from 'react-native-safe-area-context';

export function KeyboardProvider({ children }) {
  return children;
}

// Android 11+ reports the height without the navigation bar, and the real
// module includes it (see hooks/useKeyboardHeight.js).
const NAV_BAR =
  Platform.OS === 'android' && Platform.Version >= 30
    ? initialWindowMetrics?.insets.bottom || 0
    : 0;

export const KeyboardEvents = {
  addListener: (name, listener) =>
    Keyboard.addListener(name, (e) => {
      const height = e?.endCoordinates?.height || 0;
      listener({ height: height ? height + NAV_BAR : 0 });
    }),
};
