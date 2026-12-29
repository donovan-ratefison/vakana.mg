import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import BeadView from './BeadView';
import { artLabel } from '../beads/art';
import { useTheme } from '../theme';

const SIDE_PADDING = 12;

// Grid of imported beads, as wide as the window. `beads` comes from
// listCollectedBeads(). Virtualized: each cell holds an inline PNG.
export default function CollectionBeadGrid({
  beads,
  beadSize = 64,
  selectedShape = null,
  onPress,
  style,
  bottomPadding = 12,
  ListEmptyComponent,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  // The width of the pane or of the sheet, after the first layout.
  const [width, setWidth] = useState(useWindowDimensions().width);
  const inner = width - 2 * SIDE_PADDING;
  const columns = Math.max(3, Math.floor(inner / (beadSize + 52)));
  const cellWidth = Math.floor(inner / columns);

  return (
    <FlatList
      key={columns} // FlatList cannot change numColumns in place
      data={beads}
      numColumns={columns}
      keyExtractor={(item) => item.id}
      extraData={selectedShape}
      style={style}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      contentContainerStyle={{
        paddingHorizontal: SIDE_PADDING,
        paddingBottom: bottomPadding,
      }}
      keyboardShouldPersistTaps="handled"
      ListEmptyComponent={ListEmptyComponent}
      renderItem={({ item }) => {
        const selected = item.bead.shape === selectedShape;
        return (
          <TouchableOpacity
            style={[
              styles.cell,
              { width: cellWidth },
              selected && styles.cellSelected,
            ]}
            onPress={() => onPress(item)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={artLabel(item.bead.shape)}
          >
            <BeadView bead={item.bead} size={beadSize} />
            <Text style={styles.name} numberOfLines={2}>
              {item.name}
            </Text>
            {item.variant ? (
              <Text style={styles.variant} numberOfLines={1}>
                {item.variant}
              </Text>
            ) : null}
          </TouchableOpacity>
        );
      }}
    />
  );
}

const makeStyles = (colors) =>
  StyleSheet.create({
    cell: {
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 4,
      borderRadius: 12,
      borderWidth: 2,
      borderColor: 'transparent',
    },
    cellSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceMuted,
    },
    name: {
      color: colors.text,
      fontSize: 13,
      fontWeight: '600',
      textAlign: 'center',
      marginTop: 6,
    },
    variant: {
      color: colors.textMuted,
      fontSize: 12,
      textAlign: 'center',
      marginTop: 1,
    },
  });
