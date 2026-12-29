// The Collection: beads imported from `.vakana` files, in lots. The contract
// is in docs/architecture/bead-collection.md. Screens must use this module and
// not SQL against bead_lots, bead_lot_items or collected_beads.

import { Platform } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { getDb } from '../database/db';
import { ART_PREFIX, addArt, artShape, setArt } from '../beads/art';
import { LotError, MAX_LOT_BYTES, parseLot } from '../beads/lotFile';

function requireDb() {
  const db = getDb();
  if (!db) throw new Error('Database not initialised');
  return db;
}

// Fills the image registry from the open database. It replaces the images of
// the previous vault.
// ponytail: all images are in memory, load them on demand if a Collection of many hundreds of beads makes the start slow.
export async function loadBeadArt(db) {
  setArt([]);
  const rows = await db.getAllAsync(
    'SELECT id, name, variant, image, hole, fallback_shape FROM collected_beads'
  );
  setArt(rows.map((r) => ({ ...r, hole: r.hole ? JSON.parse(r.hole) : null, fallback: { shape: r.fallback_shape } })));
}

// Returns a checked lot, or null when the user cancels. Writes nothing.
export async function pickLot() {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*', // Android has no MIME type for .vakana
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? null : result.assets?.[0];
  if (!asset) return null;
  const web = Platform.OS === 'web';
  try {
    const size =
      asset.size ?? (web ? 0 : (await FileSystem.getInfoAsync(asset.uri)).size);
    if (size > MAX_LOT_BYTES) {
      throw new LotError('This file is too large. The limit is 40 MB.');
    }
    return parseLot(
      web
        ? await (await fetch(asset.uri)).text()
        : await FileSystem.readAsStringAsync(asset.uri)
    );
  } finally {
    if (web) URL.revokeObjectURL(asset.uri);
    // The cache copy has no more use. A failure here is harmless.
    else FileSystem.deleteAsync(asset.uri, { idempotent: true }).catch(() => {});
  }
}

// Deletes the beads that are in no lot and that no note, thread or preset uses.
const SWEEP_SQL = `
  DELETE FROM collected_beads
   WHERE id NOT IN (SELECT bead_id FROM bead_lot_items)
     AND '${ART_PREFIX}' || id NOT IN (
       SELECT bead_shape FROM entries WHERE bead_shape IS NOT NULL
       UNION SELECT snapshot_shape FROM thread_beads
       UNION SELECT shape FROM bead_presets)`;

// `lot` is a result of parseLot. The lot replaces the lot with the same id.
// `known` counts the beads that were in the Collection before the import.
export async function importLot(lot) {
  const db = requireDb();
  let known = 0;
  await db.withTransactionAsync(async () => {
    const before = new Set(
      (await db.getAllAsync('SELECT DISTINCT bead_id FROM bead_lot_items')).map((r) => r.bead_id)
    );
    known = lot.beads.filter((b) => before.has(b.id)).length;
    // The foreign key deletes the items of the lot.
    await db.runAsync('DELETE FROM bead_lots WHERE id = ?', [lot.id]);
    await db.runAsync(
      `INSERT INTO bead_lots (id, name, description, imported_at)
       VALUES (?, ?, ?, strftime('%Y-%m-%d %H:%M:%f', 'now'))`,
      [lot.id, lot.name, lot.description]
    );
    for (const [position, b] of lot.beads.entries()) {
      await db.runAsync(
        `INSERT INTO collected_beads
           (id, name, variant, literal, meaning, description, usage,
            themes, vintana, fady, image, hole,
            fallback_shape, fallback_pattern, fallback_mood)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           name = excluded.name, variant = excluded.variant,
           literal = excluded.literal, meaning = excluded.meaning,
           description = excluded.description, usage = excluded.usage,
           themes = excluded.themes, vintana = excluded.vintana,
           fady = excluded.fady, image = excluded.image, hole = excluded.hole`,
        [
          b.id, b.name, b.variant, b.literal, b.meaning, b.description, b.usage,
          JSON.stringify(b.themes), JSON.stringify(b.vintana), JSON.stringify(b.fady),
          b.image, b.hole ? JSON.stringify(b.hole) : '', b.fallback.shape, b.fallback.pattern, b.fallback.mood,
        ]
      );
      await db.runAsync(
        'INSERT INTO bead_lot_items (lot_id, bead_id, position) VALUES (?, ?, ?)',
        [lot.id, b.id, position]
      );
    }
    await db.runAsync(SWEEP_SQL);
  });
  addArt(lot.beads);
  return { added: lot.beads.length - known, known };
}

export async function listLots() {
  const db = getDb();
  if (!db) return [];
  return db.getAllAsync(
    `SELECT l.id, l.name, l.description,
            (SELECT COUNT(*) FROM bead_lot_items i WHERE i.lot_id = l.id) AS count
       FROM bead_lots l
      ORDER BY l.imported_at DESC, l.rowid DESC`
  );
}

const COLUMNS = `b.id, b.name, b.variant, b.literal, b.meaning, b.description,
  b.usage, b.themes, b.vintana, b.fady, b.fallback_pattern, b.fallback_mood`;

// One lot in the order of its file, or the whole Collection by name.
export async function listCollectedBeads({ lotId } = {}) {
  const db = getDb();
  if (!db) return [];
  const rows =
    lotId == null
      ? await db.getAllAsync(
          `SELECT ${COLUMNS} FROM collected_beads b
            WHERE b.id IN (SELECT bead_id FROM bead_lot_items)
            ORDER BY b.name COLLATE NOCASE, b.variant COLLATE NOCASE, b.id`
        )
      : await db.getAllAsync(
          `SELECT ${COLUMNS} FROM collected_beads b
             JOIN bead_lot_items i ON i.bead_id = b.id
            WHERE i.lot_id = ?
            ORDER BY i.position`,
          [lotId]
        );
  return rows.map(({ fallback_pattern, fallback_mood, themes, vintana, fady, ...row }) => ({
    ...row,
    themes: JSON.parse(themes),
    vintana: JSON.parse(vintana),
    fady: JSON.parse(fady),
    bead: {
      shape: artShape(row.id),
      pattern: fallback_pattern,
      mood: fallback_mood,
      glyph: '',
    },
  }));
}

// The notes, threads and presets that use the beads of the lot keep them.
export async function removeLot(id) {
  const db = requireDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM bead_lots WHERE id = ?', [id]);
    await db.runAsync(SWEEP_SQL);
  });
  await loadBeadArt(db);
}

export async function listEntriesWithCollectedBead(id) {
  const db = getDb();
  if (!db) return [];
  return db.getAllAsync(
    `SELECT id, title, date, is_private FROM entries
      WHERE bead_shape = ?
      ORDER BY date DESC, created_at DESC, id DESC
      LIMIT 50`,
    [artShape(id)]
  );
}
