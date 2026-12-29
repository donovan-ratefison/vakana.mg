import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useNavigationState } from '@react-navigation/native';
import { useLayout, WEB_TOP } from '../hooks/useLayout';

const READING_WIDTH = 760;
const FULL_WIDTH = ['Collection', 'Onboarding'];
// The top padding of the header of each screen is the room of a status bar.
const HEADER_TOP = { EntryEditor: 40, ThreadArticleComposer: 56 };
const isWeb = Platform.OS === 'web';

// Around each screen of the stack: the reading width, the top space on web,
// and the screens that another one covers.
export default function ScreenFrame({ route, children }) {
  const { wide } = useLayout();
  // Number of screens above this one. A screen that closes has none.
  const depth = useNavigationState((state) => {
    const i = state.routes.findIndex((r) => r.key === route.key);
    return i < 0 ? 0 : state.index - i;
  });
  const introOpen = useNavigationState(
    (state) => state.routes[state.index].name === 'Onboarding'
  );
  const isHome = route.name === 'Home';
  // The intro slides take the full window.
  const beside = isHome && wide && !introOpen;
  // Native: the screen immediately below stays drawn for the transition.
  const covered = !beside && depth > (isWeb ? 0 : 1);

  return (
    <View
      style={[styles.frame, covered && styles.covered]}
      aria-hidden={!beside && depth > 0}
    >
      <View
        style={[
          styles.content,
          !isHome && !FULL_WIDTH.includes(route.name) && styles.reading,
          isWeb && !isHome && route.name !== 'Onboarding' && {
            marginTop: `calc(${WEB_TOP} - ${HEADER_TOP[route.name] ?? 60}px)`,
          },
        ]}
      >
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  frame: { flex: 1, alignItems: 'center', overflow: 'hidden' },
  // Not `display: none`: a scroll view would lose its position.
  covered: isWeb ? { visibility: 'hidden' } : { opacity: 0 },
  content: { flex: 1, width: '100%' },
  reading: { maxWidth: READING_WIDTH },
});
