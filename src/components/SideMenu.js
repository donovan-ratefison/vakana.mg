import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ViewIcon from './ViewIcon';
import { useTheme } from '../theme';
import { WEB_TOP } from '../hooks/useLayout';

// The menu of the wide layouts, in place of the bottom navigation: icon above
// a short label on a tablet, icon and label in a row on a desktop.
export default function SideMenu({
  width,
  compact,
  views, // [{ key, label }]
  view, // the selected view, or null
  section, // 'Collection', 'Settings' or null
  onView,
  onNewNote,
  onPhoto,
  onVoice,
  onSection,
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => makeStyles(colors, compact), [colors, compact]);

  const item = ({ key, label, selected, onPress, icon }) => {
    const color = selected ? colors.primary : colors.textMuted;
    return (
      <Pressable
        key={key}
        onPress={onPress}
        style={[styles.item, selected && styles.itemSelected]}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={label}
      >
        {icon ? (
          <Ionicons name={icon} size={22} color={color} />
        ) : (
          <ViewIcon view={key} size={22} color={color} />
        )}
        <Text style={[styles.label, { color }]} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    );
  };
  const quick = (icon, label, name, onPress) => (
    <Pressable
      onPress={onPress}
      style={styles.quick}
      accessibilityRole="button"
      accessibilityLabel={name}
    >
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={styles.quickLabel} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ScrollView
      role="navigation"
      style={[styles.menu, { width }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingLeft: insets.left + 8,
          paddingTop: Platform.OS === 'web' ? WEB_TOP : insets.top + 16,
          paddingBottom: insets.bottom + 12,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {views.map(({ key, label }) =>
        item({ key, label, selected: key === view, onPress: () => onView(key) })
      )}
      <Pressable
        onPress={onNewNote}
        style={styles.newNote}
        accessibilityRole="button"
        accessibilityLabel="New note"
      >
        <Ionicons name="add" size={24} color={colors.primaryOnPrimary} />
        <Text style={[styles.label, styles.newNoteLabel]} numberOfLines={1}>
          New note
        </Text>
      </Pressable>
      <View style={styles.quickRow}>
        {quick('camera-outline', 'Photo', 'Quick photo', onPhoto)}
        {quick('mic-outline', 'Voice', 'Quick voice note', onVoice)}
      </View>
      <View style={styles.spacer} />
      {item({
        key: 'Collection',
        label: 'Collection',
        icon: 'albums-outline',
        selected: section === 'Collection',
        onPress: () => onSection('Collection'),
      })}
      {item({
        key: 'Settings',
        label: 'Settings',
        icon: 'settings-outline',
        selected: section === 'Settings',
        onPress: () => onSection('Settings'),
      })}
    </ScrollView>
  );
}

const makeStyles = (colors, compact) => {
  const entry = {
    flexDirection: compact ? 'column' : 'row',
    alignItems: 'center',
    justifyContent: compact ? 'center' : 'flex-start',
    gap: compact ? 3 : 12,
    minHeight: compact ? 56 : 44,
    paddingHorizontal: compact ? 0 : 12,
    borderRadius: 10,
  };
  return StyleSheet.create({
    menu: {
      flexGrow: 0,
      flexShrink: 0,
      backgroundColor: colors.surface,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: colors.border,
    },
    content: { flexGrow: 1, gap: 4, paddingRight: 8 },
    item: entry,
    itemSelected: { backgroundColor: colors.surfaceMuted },
    label: { fontSize: compact ? 11 : 14, fontWeight: '600' },
    newNote: { ...entry, marginTop: 12, backgroundColor: colors.primary },
    newNoteLabel: { color: colors.primaryOnPrimary },
    quickRow: { flexDirection: compact ? 'column' : 'row', gap: 4 },
    quick: {
      flex: compact ? undefined : 1,
      flexDirection: compact ? 'column' : 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: compact ? 2 : 8,
      minHeight: 44,
      borderRadius: 10,
    },
    quickLabel: {
      color: colors.text,
      fontSize: compact ? 11 : 13,
      fontWeight: '500',
    },
    spacer: { flexGrow: 1, minHeight: 12 },
  });
};
