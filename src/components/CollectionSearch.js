import React, { useMemo } from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme';

// Search in the Collection of imported beads (CollectionScreen and the
// Collection tab of BeadComposer). Not related to the thread collections.

const fold = (s) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Each word of the query must be in the name, the variant or a meaning.
export function filterCollectedBeads(beads, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return beads;
  return beads.filter((b) => {
    const text = fold([b.name, b.variant, b.literal, b.meaning].join('\n'));
    return words.every((w) => text.includes(w));
  });
}

export default function CollectionSearch({ value, onChangeText, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <View style={[styles.box, style]}>
      <Ionicons name="search" size={18} color={colors.textMuted} />
      <TextInput
        style={styles.input}
        placeholder="Search the Collection…"
        placeholderTextColor={colors.placeholder}
        accessibilityLabel="Search the Collection"
        value={value}
        onChangeText={onChangeText}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {value ? (
        <TouchableOpacity
          onPress={() => onChangeText('')}
          style={styles.clear}
          accessibilityRole="button"
          accessibilityLabel="Clear search"
        >
          <Ionicons name="close" size={18} color={colors.textMuted} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    box: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      minHeight: 46,
      paddingLeft: 12,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    input: {
      flex: 1,
      minWidth: 0,
      minHeight: 44,
      paddingVertical: 9,
      color: colors.text,
      fontSize: 15,
    },
    clear: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
    },
  });
