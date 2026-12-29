import React, { useEffect, useMemo, useState } from 'react';
import {
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import BeadView from './BeadView';
import CollectionSheet from './CollectionSheet';
import { listEntriesWithCollectedBead } from '../services/beadCollection';
import { useTheme } from '../theme';
import { warn } from '../utils/log';
import { isPrivate, MASKED_TITLE } from '../utils/privacy';

// Details of one imported bead. `item` comes from listCollectedBeads().
export default function CollectionBeadSheet({
  item,
  onClose,
  onOpenEntry,
  onWriteNote,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  // null while the notes load, false after an error.
  const [notes, setNotes] = useState(null);

  useEffect(() => {
    let alive = true;
    listEntriesWithCollectedBead(item.id).then(
      (rows) => alive && setNotes(rows),
      (e) => {
        warn('listEntriesWithCollectedBead', e);
        if (alive) setNotes(false);
      }
    );
    return () => {
      alive = false;
    };
  }, [item.id]);

  const fields = [
    ['Literal meaning', item.literal],
    ['Meaning', item.meaning],
    ['Description', item.description],
    ['Use', item.usage],
    ['Themes', item.themes.join(', ')],
    ['Destinies', item.vintana.join(', ')],
    ['Not for (fady)', item.fady.join(', ')],
  ].filter(([, value]) => value);

  return (
    <CollectionSheet onClose={onClose}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <BeadView bead={item.bead} size={144} />
          <Text style={styles.name} accessibilityRole="header">
            {item.name}
          </Text>
          {item.variant ? (
            <Text style={styles.variant}>{item.variant}</Text>
          ) : null}
        </View>

        {fields.map(([label, value]) => (
          <View key={label}>
            <Text style={styles.label}>{label}</Text>
            <Text style={styles.value}>{value}</Text>
          </View>
        ))}

        <Text style={styles.label}>Notes with this bead</Text>
        {notes === false ? (
          <Text style={styles.muted}>Vakana cannot load the notes.</Text>
        ) : notes?.length === 0 ? (
          <Text style={styles.muted}>No notes.</Text>
        ) : null}
        {(notes || []).map((entry) => {
          const masked = isPrivate(entry);
          return (
            <TouchableOpacity
              key={entry.id}
              style={styles.row}
              onPress={() => onOpenEntry(entry.id)}
              activeOpacity={0.7}
              accessibilityRole="button"
              accessibilityLabel={`Open ${
                masked ? 'private entry' : entry.title || 'untitled entry'
              }, ${entry.date}`}
            >
              <View style={styles.rowBody}>
                <Text
                  style={[styles.rowTitle, masked && styles.rowTitleMasked]}
                  numberOfLines={1}
                >
                  {masked ? MASKED_TITLE : entry.title || 'Untitled'}
                </Text>
                <Text style={styles.rowDate}>{entry.date}</Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
      <TouchableOpacity
        style={styles.action}
        onPress={() => onWriteNote(item.bead)}
        accessibilityRole="button"
      >
        <Ionicons
          name="create-outline"
          size={18}
          color={colors.primaryOnPrimary}
        />
        <Text style={styles.actionText}>Write a note with this bead</Text>
      </TouchableOpacity>
    </CollectionSheet>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    scroll: { flexGrow: 0, flexShrink: 1 },
    content: { paddingHorizontal: 20, paddingBottom: 16 },
    hero: { alignItems: 'center', paddingTop: 8 },
    name: {
      color: colors.text,
      fontSize: 20,
      fontWeight: '700',
      textAlign: 'center',
      marginTop: 12,
    },
    variant: {
      color: colors.textMuted,
      fontSize: 15,
      textAlign: 'center',
      marginTop: 2,
    },
    label: {
      color: colors.textMuted,
      fontSize: 12,
      fontWeight: '700',
      textTransform: 'uppercase',
      letterSpacing: 0.5,
      marginTop: 16,
      marginBottom: 4,
    },
    value: { color: colors.text, fontSize: 15, lineHeight: 22 },
    muted: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 52,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    rowBody: { flex: 1, minWidth: 0 },
    rowTitle: { color: colors.text, fontSize: 15, fontWeight: '600' },
    rowTitleMasked: {
      color: colors.textMuted,
      fontStyle: 'italic',
      fontWeight: '400',
    },
    rowDate: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
    action: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      minHeight: 46,
      marginHorizontal: 20,
      marginTop: 8,
      borderRadius: 10,
      backgroundColor: colors.primary,
    },
    actionText: {
      color: colors.primaryOnPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
  });
