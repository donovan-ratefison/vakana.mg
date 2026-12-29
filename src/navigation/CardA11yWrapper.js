import React, { useImperativeHandle, useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';

// Replaces the file of the same name in @react-navigation/stack
// (metro.config.js). The library hides each screen that is not focused from
// touch and from screen readers. In a wide layout, the list and the menu stay
// in use beside the detail, which is a `transparentModal` card.
export const CardA11yWrapper = React.forwardRef(function CardA11yWrapper(
  { focused, active, animated, isNextScreenTransparent, children },
  ref
) {
  const [inert, setInert] = useState(false);
  useImperativeHandle(ref, () => ({ setInert }), []);

  const beside = isNextScreenTransparent && !focused;
  const blocked = !beside && (animated ? inert : !focused);
  const hidden = !animated && !focused && !beside;

  return (
    <View
      aria-hidden={!focused && !beside}
      pointerEvents={blocked ? 'none' : 'box-none'}
      style={[
        StyleSheet.absoluteFill,
        {
          overflow: active ? undefined : 'hidden',
          display: Platform.OS !== 'web' && hidden ? 'none' : 'flex',
          visibility: hidden ? 'hidden' : 'visible',
        },
      ]}
      collapsable={false}
    >
      {children}
    </View>
  );
});
