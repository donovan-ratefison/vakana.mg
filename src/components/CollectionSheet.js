import React, { useMemo } from 'react';
import {
  Modal,
  Pressable,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { useSheetLayout } from '../hooks/useSheetLayout';

// Bottom sheet of the Collection. Mount it to open it, unmount it to close it.
// The dismiss area is a sibling of the sheet, so that the scroll works from
// empty space (see BeadComposer). One scrolling child must have
// `flexGrow: 0, flexShrink: 1`.
export default function CollectionSheet({ onClose, children }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const dialog = useSheetLayout();
  const { height } = useWindowDimensions();
  return (
    <Modal
      visible
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, dialog.backdrop]}>
        <Pressable
          style={[styles.dismiss, dialog.dismiss]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close"
        />
        <View
          style={[
            styles.sheet,
            dialog.sheet,
            {
              maxHeight: Math.round(height * 0.85),
              paddingBottom: Math.max(16, insets.bottom + 8),
            },
          ]}
        >
          <View style={[styles.handle, dialog.handle]} />
          {children}
        </View>
      </View>
    </Modal>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(0,0,0,0.4)',
      justifyContent: 'flex-end',
    },
    dismiss: { flex: 1 },
    sheet: {
      backgroundColor: colors.background,
      borderTopLeftRadius: 20,
      borderTopRightRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      paddingTop: 8,
    },
    handle: {
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.borderStrong,
      alignSelf: 'center',
      marginBottom: 12,
    },
  });
