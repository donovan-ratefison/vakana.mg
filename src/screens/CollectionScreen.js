import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import CollectionBeadGrid from '../components/CollectionBeadGrid';
import CollectionBeadSheet from '../components/CollectionBeadSheet';
import CollectionImportSheet, {
  pickLotOrAlert,
} from '../components/CollectionImportSheet';
import CollectionSearch, {
  filterCollectedBeads,
} from '../components/CollectionSearch';
import {
  listCollectedBeads,
  listLots,
  removeLot,
} from '../services/beadCollection';
import { useTheme } from '../theme';
import { warn } from '../utils/log';
import { openStudio } from '../utils/studio';

// The Collection: beads imported from the `.vakana` files of Vakana Studio.
// Not related to the thread collections (services/collections.js).
export default function CollectionScreen({ navigation, route }) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [wideHeader, setWideHeader] = useState(false);

  const [lots, setLots] = useState([]);
  const [lotId, setLotId] = useState(null); // null = all lots
  // null while the beads load, false after an error.
  const [beads, setBeads] = useState(null);
  const [query, setQuery] = useState('');
  const [openBead, setOpenBead] = useState(null);
  const [pendingLot, setPendingLot] = useState(null);
  const requestRef = useRef(0);

  const load = useCallback(async (id) => {
    const request = ++requestRef.current;
    try {
      const [nextLots, nextBeads] = await Promise.all([
        listLots(),
        listCollectedBeads(id == null ? {} : { lotId: id }),
      ]);
      if (request !== requestRef.current) return;
      setLots(nextLots);
      setBeads(nextBeads);
    } catch (e) {
      warn('CollectionScreen.load', e);
      if (request === requestRef.current) setBeads(false);
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  // A lot that Vakana Studio sent in the address of the app (App.js).
  const sentLot = route.params?.lot;
  useEffect(() => {
    if (sentLot) setPendingLot(sentLot);
  }, [sentLot]);

  const selectLot = (id) => {
    setLotId(id);
    load(id);
  };

  const shown = useMemo(
    () => filterCollectedBeads(beads || [], query),
    [beads, query]
  );
  const lot = lots.find((l) => l.id === lotId);

  const startImport = async () => setPendingLot(await pickLotOrAlert());

  const confirmRemove = () =>
    Alert.alert(
      `Remove lot "${lot.name}"?`,
      'The notes that use these beads keep them.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove lot',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeLot(lot.id);
              selectLot(null);
            } catch (e) {
              warn('removeLot', e);
              Alert.alert('Remove lot', 'Vakana did not remove the lot. Try again.');
            }
          },
        },
      ]
    );

  const chip = (id, label) => {
    const selected = id === lotId;
    return (
      <TouchableOpacity
        key={id ?? 'all'}
        style={[styles.chip, selected && styles.chipSelected]}
        onPress={() => selectLot(id)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={id == null ? 'All lots' : `Lot ${label}`}
      >
        <Text
          style={[styles.chipText, selected && styles.chipTextSelected]}
          numberOfLines={1}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  };

  const message = (text, label, onPress, second) => (
    <View style={styles.message}>
      <Text style={styles.messageText}>{text}</Text>
      <TouchableOpacity
        style={styles.messageButton}
        onPress={onPress}
        accessibilityRole="button"
      >
        <Text style={styles.messageButtonText}>{label}</Text>
      </TouchableOpacity>
      {second}
    </View>
  );

  return (
    <View style={styles.container}>
      <View
        style={styles.header}
        onLayout={(e) => setWideHeader(e.nativeEvent.layout.width >= 520)}
      >
        <TouchableOpacity
          style={styles.back}
          onPress={() => navigation.goBack()}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.primary} />
        </TouchableOpacity>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          Collection
        </Text>
        {/* A phone has no room for the title and two labels: icons only. */}
        <TouchableOpacity
          style={styles.import}
          onPress={openStudio}
          accessibilityRole="link"
          accessibilityLabel="Create a bead"
        >
          <Ionicons name="add" size={20} color={colors.primary} />
          {wideHeader ? (
            <Text style={styles.importText}>Create a bead</Text>
          ) : null}
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.import}
          onPress={startImport}
          accessibilityRole="button"
          accessibilityLabel="Import beads"
        >
          <Ionicons name="download-outline" size={18} color={colors.primary} />
          {wideHeader ? (
            <Text style={styles.importText}>Import beads</Text>
          ) : null}
        </TouchableOpacity>
      </View>

      {lots.length > 0 ? (
        <>
          <CollectionSearch
            value={query}
            onChangeText={setQuery}
            style={styles.search}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            style={styles.chips}
            contentContainerStyle={styles.chipsContent}
          >
            {chip(null, 'All')}
            {lots.map((l) => chip(l.id, l.name))}
          </ScrollView>
          {lot ? (
            <View style={styles.lotRow}>
              <Text style={styles.lotText}>
                {lot.name} · {lot.count} {lot.count === 1 ? 'bead' : 'beads'}
              </Text>
              <TouchableOpacity
                style={styles.remove}
                onPress={confirmRemove}
                accessibilityRole="button"
              >
                <Ionicons name="trash-outline" size={16} color={colors.danger} />
                <Text style={styles.removeText}>Remove lot</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </>
      ) : null}

      {beads === null ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : beads === false ? (
        message('Vakana cannot load the Collection.', 'Try again', () =>
          load(lotId)
        )
      ) : lots.length === 0 ? (
        message(
          'Create beads in Vakana Studio, or import a lot of beads.',
          'Import beads',
          startImport,
          <TouchableOpacity
            style={styles.create}
            onPress={openStudio}
            accessibilityRole="link"
          >
            <Text style={styles.importText}>Create a bead</Text>
          </TouchableOpacity>
        )
      ) : (
        <CollectionBeadGrid
          beads={shown}
          onPress={setOpenBead}
          style={styles.grid}
          bottomPadding={24 + insets.bottom}
          ListEmptyComponent={message(
            'No bead matches your search.',
            'Clear search',
            () => setQuery('')
          )}
        />
      )}

      {openBead ? (
        <CollectionBeadSheet
          item={openBead}
          onClose={() => setOpenBead(null)}
          onOpenEntry={(entryId) => {
            setOpenBead(null);
            navigation.push('EntryEditor', { entryId });
          }}
          onWriteNote={(bead) => {
            setOpenBead(null);
            navigation.push('EntryEditor', { entryId: null, bead });
          }}
        />
      ) : null}
      {pendingLot ? (
        <CollectionImportSheet
          key={pendingLot.id}
          lot={pendingLot}
          onImported={(imported) => {
            setQuery('');
            selectLot(imported.id);
          }}
          onClose={() => setPendingLot(null)}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 20,
      paddingTop: 60,
      paddingBottom: 12,
    },
    back: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.surfaceMuted,
      justifyContent: 'center',
      alignItems: 'center',
    },
    title: { flex: 1, fontSize: 22, fontWeight: '700', color: colors.text },
    import: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: 12,
      borderRadius: 22,
      backgroundColor: colors.surfaceMuted,
    },
    importText: { color: colors.primary, fontSize: 14, fontWeight: '600' },
    search: { marginHorizontal: 20 },
    chips: { flexGrow: 0, flexShrink: 0, marginTop: 8 },
    chipsContent: { alignItems: 'center', gap: 8, paddingHorizontal: 20 },
    chip: {
      minHeight: 44,
      maxWidth: 220,
      justifyContent: 'center',
      paddingHorizontal: 16,
      borderRadius: 22,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surfaceMuted,
    },
    chipSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.primary,
    },
    chipText: { color: colors.text, fontSize: 14, fontWeight: '600' },
    chipTextSelected: { color: colors.primaryOnPrimary },
    lotRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 44,
      paddingHorizontal: 20,
      marginTop: 4,
    },
    lotText: { flex: 1, color: colors.textMuted, fontSize: 13 },
    remove: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      minHeight: 44,
    },
    removeText: { color: colors.danger, fontSize: 13, fontWeight: '600' },
    grid: { flex: 1, marginTop: 8 },
    loading: { marginTop: 48 },
    message: { alignItems: 'center', paddingHorizontal: 32, paddingTop: 48 },
    messageText: {
      color: colors.textMuted,
      fontSize: 15,
      lineHeight: 22,
      textAlign: 'center',
    },
    messageButton: {
      minHeight: 44,
      justifyContent: 'center',
      marginTop: 16,
      paddingHorizontal: 20,
      borderRadius: 10,
      backgroundColor: colors.primary,
    },
    create: {
      minHeight: 44,
      justifyContent: 'center',
      marginTop: 8,
      paddingHorizontal: 20,
    },
    messageButtonText: {
      color: colors.primaryOnPrimary,
      fontSize: 15,
      fontWeight: '700',
    },
  });
