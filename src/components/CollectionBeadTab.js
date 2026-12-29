import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Text,
  TouchableOpacity,
  View,
  StyleSheet,
} from 'react-native';
import CollectionBeadGrid from './CollectionBeadGrid';
import CollectionImportSheet, { pickLotOrAlert } from './CollectionImportSheet';
import CollectionSearch, { filterCollectedBeads } from './CollectionSearch';
import { listCollectedBeads } from '../services/beadCollection';
import { useTheme } from '../theme';
import { warn } from '../utils/log';
import { openStudio } from '../utils/studio';

const SEARCH_THRESHOLD = 12;

// "Collection" tab of BeadComposer: the user picks one imported bead.
// `onOpenCollection` is optional. A caller that has its own Modal open leaves
// it out, because that Modal would stay above the Collection screen.
export default function CollectionBeadTab({
  selectedShape,
  onPick,
  onOpenCollection,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  // null while the beads load, false after an error.
  const [beads, setBeads] = useState(null);
  const [query, setQuery] = useState('');
  const [lot, setLot] = useState(null);

  const load = useCallback(async () => {
    try {
      setBeads(await listCollectedBeads());
    } catch (e) {
      warn('listCollectedBeads', e);
      setBeads(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(
    () => filterCollectedBeads(beads || [], query),
    [beads, query]
  );

  const link = (label, onPress, role = 'button') => (
    <TouchableOpacity
      style={styles.link}
      onPress={onPress}
      accessibilityRole={role}
    >
      <Text style={styles.linkText}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.body}>
      {beads === null ? (
        <ActivityIndicator style={styles.loading} color={colors.primary} />
      ) : beads === false ? (
        <>
          <Text style={styles.message}>Vakana cannot load the Collection.</Text>
          {link('Try again', load)}
        </>
      ) : beads.length === 0 ? (
        <>
          <Text style={styles.message}>The Collection has no beads.</Text>
          {link('Import beads', async () => setLot(await pickLotOrAlert()))}
        </>
      ) : (
        <>
          {beads.length > SEARCH_THRESHOLD ? (
            <CollectionSearch
              value={query}
              onChangeText={setQuery}
              style={styles.search}
            />
          ) : null}
          <CollectionBeadGrid
            beads={shown}
            beadSize={44}
            selectedShape={selectedShape}
            onPress={onPick}
            style={styles.grid}
            ListEmptyComponent={
              <Text style={styles.message}>No bead matches your search.</Text>
            }
          />
          {onOpenCollection
            ? link('Open the Collection', onOpenCollection)
            : null}
        </>
      )}
      {beads ? link('Create a bead', openStudio, 'link') : null}
      {lot ? (
        <CollectionImportSheet
          lot={lot}
          onImported={load}
          onClose={() => setLot(null)}
        />
      ) : null}
    </View>
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    body: { flexShrink: 1 },
    loading: { paddingVertical: 32 },
    message: {
      color: colors.textMuted,
      fontSize: 14,
      lineHeight: 20,
      textAlign: 'center',
      paddingHorizontal: 20,
      paddingVertical: 16,
    },
    search: { marginHorizontal: 20, marginBottom: 8 },
    grid: { flexGrow: 0, flexShrink: 1 },
    link: {
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 20,
    },
    linkText: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  });
