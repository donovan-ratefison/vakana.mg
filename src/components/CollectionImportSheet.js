import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import CollectionSheet from './CollectionSheet';
import { LotError } from '../beads/lotFile';
import { importLot, pickLot } from '../services/beadCollection';
import { useTheme } from '../theme';
import { DIALOG_WIDTH, sheetLayoutFor } from '../hooks/useSheetLayout';
import { warn } from '../utils/log';

const THUMB = 56;
const count = (n) => `${n} ${n === 1 ? 'bead' : 'beads'}`;

export function alertLotError(e) {
  Alert.alert(
    'Import beads',
    e instanceof LotError
      ? e.message
      : 'Vakana cannot read this lot. In Vakana Studio, save a .vakana file, then import it.'
  );
}

// Lets the user choose a .vakana file. Returns the lot, or null after a cancel
// or an error (the user sees the error).
export async function pickLotOrAlert() {
  try {
    return await pickLot();
  } catch (e) {
    alertLotError(e);
    return null;
  }
}

// Shows the content of a lot before the import. Nothing is written before the
// user taps "Import N beads". The result shows in the same sheet.
export default function CollectionImportSheet({ lot, onImported, onClose }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const sheetWidth = sheetLayoutFor(width).sheet ? DIALOG_WIDTH : width;
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const columns = Math.floor((sheetWidth - 40) / (THUMB + 8));
  const total = lot.beads.length;

  const handleImport = async () => {
    if (busy) return;
    setBusy(true);
    try {
      setResult(await importLot(lot));
      onImported(lot);
    } catch (e) {
      warn('importLot', e);
      Alert.alert('Import beads', 'Vakana did not import the beads. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const close = () => {
    if (!busy) onClose();
  };

  if (result) {
    return (
      <CollectionSheet onClose={close}>
        <Text style={styles.title}>{lot.name}</Text>
        <Text style={styles.text} accessibilityLiveRegion="polite">
          {result.added
            ? `${count(result.added)} added.`
            : 'No new beads.'}
          {result.known
            ? ` ${count(result.known)} already in the Collection.`
            : ''}
        </Text>
        <View style={styles.footer}>
          <TouchableOpacity
            style={styles.primary}
            onPress={close}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Done</Text>
          </TouchableOpacity>
        </View>
      </CollectionSheet>
    );
  }

  return (
    <CollectionSheet onClose={close}>
      <Text style={styles.title}>{lot.name}</Text>
      <Text style={styles.text}>{count(total)}</Text>
      <FlatList
        key={columns}
        data={lot.beads}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          lot.description ? (
            <Text style={styles.description}>{lot.description}</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <Image
            source={{ uri: item.image }}
            style={styles.thumb}
            resizeMode="contain"
            accessible
            accessibilityRole="image"
            accessibilityLabel={
              item.variant ? `${item.name} (${item.variant})` : item.name
            }
          />
        )}
      />
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.secondary, busy && styles.disabled]}
          onPress={close}
          disabled={busy}
          accessibilityRole="button"
        >
          <Text style={styles.secondaryText}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primary, busy && styles.disabled]}
          onPress={handleImport}
          disabled={busy}
          accessibilityRole="button"
          accessibilityState={{ disabled: busy, busy }}
        >
          <Text style={styles.primaryText}>
            {busy ? 'Importing…' : `Import ${count(total)}`}
          </Text>
        </TouchableOpacity>
      </View>
    </CollectionSheet>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    title: {
      color: colors.text,
      fontSize: 18,
      fontWeight: '700',
      paddingHorizontal: 20,
    },
    text: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 20,
      marginTop: 4,
      paddingHorizontal: 20,
    },
    description: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 20,
      marginBottom: 12,
    },
    list: { flexGrow: 0, flexShrink: 1, marginTop: 12 },
    listContent: { paddingHorizontal: 20 },
    thumb: { width: THUMB, height: THUMB, margin: 4 },
    footer: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      gap: 8,
      paddingHorizontal: 20,
      paddingTop: 16,
    },
    secondary: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    secondaryText: { color: colors.text, fontSize: 14, fontWeight: '600' },
    primary: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 18,
      borderRadius: 8,
      backgroundColor: colors.primary,
    },
    primaryText: {
      color: colors.primaryOnPrimary,
      fontSize: 14,
      fontWeight: '700',
    },
    disabled: { opacity: 0.5 },
  });
