import { readFileSync } from 'fs';
import path from 'path';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { COLLECTION_SCHEMA, getDb } from '../../database/db';
import { getArt, setArt } from '../../beads/art';
import { LotError } from '../../beads/lotFile';
import { computeFusedBead } from '../entryFusion';
import {
  importLot,
  listCollectedBeads,
  listEntriesWithCollectedBead,
  listLots,
  loadBeadArt,
  pickLot,
  removeLot,
} from '../beadCollection';
import { makeLot, PNG } from '../../beads/__tests__/lotFixture';

jest.mock('expo-sqlite', () => ({}));
jest.mock('expo-document-picker', () => ({ getDocumentAsync: jest.fn() }));
jest.mock('expo-file-system/legacy', () => ({
  getInfoAsync: jest.fn(),
  readAsStringAsync: jest.fn(),
  deleteAsync: jest.fn(async () => {}),
}));
jest.mock('../../database/db', () => ({
  ...jest.requireActual('../../database/db'),
  getDb: jest.fn(),
}));

// A real SQLite in memory, behind the part of the expo-sqlite API in use.
// jest 29 cannot require 'node:sqlite'.
const sqlite = process.getBuiltinModule?.('node:sqlite');

function openDb(bytesFrom) {
  const raw = new sqlite.DatabaseSync(bytesFrom || ':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  return {
    raw,
    execAsync: async (sql) => raw.exec(sql),
    getAllAsync: async (sql, params = []) => raw.prepare(sql).all(...params).map((r) => ({ ...r })),
    runAsync: async (sql, params = []) => raw.prepare(sql).run(...params),
    withTransactionAsync: async (task) => {
      raw.exec('BEGIN');
      try {
        await task();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

(sqlite ? describe : describe.skip)('the Collection in SQLite', () => {
  let db;
  const stored = () => db.raw.prepare('SELECT id FROM collected_beads ORDER BY id').all().map((r) => r.id);
  const note = (shape, date = '2026-05-12') =>
    db.raw
      .prepare("INSERT INTO entries (title, date, bead_shape) VALUES ('Note', ?, ?)")
      .run(date, shape);

  beforeEach(async () => {
    setArt([]);
    db = openDb();
    db.raw.exec(`
      CREATE TABLE entries (id INTEGER PRIMARY KEY, title TEXT, date TEXT, bead_shape TEXT,
        is_private INTEGER DEFAULT 0, created_at TEXT DEFAULT (datetime('now')));
      CREATE TABLE thread_beads (id INTEGER PRIMARY KEY, snapshot_shape TEXT NOT NULL);
      CREATE TABLE bead_presets (id INTEGER PRIMARY KEY, shape TEXT NOT NULL);
    `);
    await db.execAsync(COLLECTION_SCHEMA);
    getDb.mockReturnValue(db);
  });
  afterEach(() => db.raw.close());

  it('imports a lot, and a second import makes no duplicate', async () => {
    expect(await importLot(makeLot())).toEqual({ added: 2, known: 0 });
    expect(await importLot(makeLot())).toEqual({ added: 0, known: 2 });
    expect(await listLots()).toEqual([
      { id: 'decouverte', name: 'Découverte', description: '', count: 2 },
    ]);
    const [first] = await listCollectedBeads({ lotId: 'decouverte' });
    expect(first).toEqual({
      id: 'red-barrel-1',
      name: 'Red Barrel',
      variant: 'Striped',
      literal: 'a small barrel',
      meaning: 'plenty',
      description: '',
      usage: '',
      themes: ['Prospérité'],
      vintana: ['Destiny one'],
      fady: [],
      bead: { shape: 'vk:red-barrel-1', pattern: 'striped', mood: 'charcoal', glyph: '' },
    });
    expect((await listCollectedBeads()).map((b) => b.name)).toEqual(['Blue Round', 'Red Barrel']);
    expect(getArt('vk:red-barrel-1').uri).toBe(PNG);
  });

  it('lists the last imported lot first and shares the beads between lots', async () => {
    await importLot(makeLot('one'));
    await importLot(makeLot('two', [makeLot().beads[0]]));
    expect((await listLots()).map((l) => l.id)).toEqual(['two', 'one']);
    expect(await listCollectedBeads()).toHaveLength(2);

    await removeLot('one');
    expect(stored()).toEqual(['red-barrel-1']);
    expect(getArt('vk:blue-round-2')).toBeNull();
  });

  it('writes nothing when the import fails', async () => {
    const lot = makeLot();
    lot.beads[1].image = null;
    await expect(importLot(lot)).rejects.toThrow();
    expect(stored()).toEqual([]);
    expect(await listLots()).toEqual([]);
    expect(getArt('vk:red-barrel-1')).toBeNull();
  });

  it.each([
    ['a note', () => note('vk:blue-round-2')],
    ['a thread', () => db.raw.exec("INSERT INTO thread_beads (snapshot_shape) VALUES ('vk:blue-round-2')")],
    ['a preset', () => db.raw.exec("INSERT INTO bead_presets (shape) VALUES ('vk:blue-round-2')")],
  ])('keeps the image of a bead that %s uses after its lot is removed', async (_, use) => {
    await importLot(makeLot());
    use();
    await removeLot('decouverte');

    expect(await listLots()).toEqual([]);
    expect(await listCollectedBeads()).toEqual([]);
    expect(stored()).toEqual(['blue-round-2']);
    expect(getArt('vk:blue-round-2').uri).toBe(PNG);
    // The bead comes back to the Collection: it counts as added.
    expect(await importLot(makeLot())).toEqual({ added: 2, known: 0 });
  });

  it('lists the notes with a bead, the most recent first', async () => {
    note('vk:blue-round-2', '2026-01-01');
    note('vk:blue-round-2', '2026-02-01');
    note('round', '2026-03-01');
    expect((await listEntriesWithCollectedBead('blue-round-2')).map((e) => [e.id, e.date])).toEqual([
      [2, '2026-02-01'],
      [1, '2026-01-01'],
    ]);
  });

  // The backup copies the bytes of the database (services/backup.js stageDb,
  // web/backupArchive.js serializeAsync), so a copy must be sufficient to
  // draw the beads.
  it('gives the images back from a copy of the database file', async () => {
    const file = path.join(require('os').tmpdir(), `vakana-collection-${process.pid}.db`);
    require('fs').rmSync(file, { force: true });
    await importLot(makeLot());
    db.raw.exec(`VACUUM INTO '${file}'`);
    expect(readFileSync(file).includes(PNG)).toBe(true);

    setArt([]);
    const copy = openDb(file);
    try {
      await loadBeadArt(copy);
    } finally {
      copy.raw.close();
      require('fs').rmSync(file, { force: true });
    }
    expect(getArt('vk:red-barrel-1')).toMatchObject({ name: 'Red Barrel', uri: PNG });
  });
});

describe('pickLot', () => {
  const asset = { uri: 'file:///cache/a.vakana', size: 1000 };
  beforeEach(() => jest.clearAllMocks());

  it('gives null when the user cancels', async () => {
    DocumentPicker.getDocumentAsync.mockResolvedValue({ canceled: true, assets: null });
    expect(await pickLot()).toBeNull();
  });

  it('gives the checked lot and deletes the cache copy', async () => {
    DocumentPicker.getDocumentAsync.mockResolvedValue({ canceled: false, assets: [asset] });
    FileSystem.readAsStringAsync.mockResolvedValue(JSON.stringify(makeLot()));
    expect((await pickLot()).beads).toHaveLength(2);
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(asset.uri, { idempotent: true });
  });

  it('refuses a file that is too large before it reads it', async () => {
    DocumentPicker.getDocumentAsync.mockResolvedValue({
      canceled: false,
      assets: [{ ...asset, size: 41 * 1024 * 1024 }],
    });
    await expect(pickLot()).rejects.toThrow(LotError);
    expect(FileSystem.readAsStringAsync).not.toHaveBeenCalled();
  });
});

it('a fusion keeps the pattern and the mood of a collected bead', () => {
  const art = { shape: 'vk:blue-round-2', pattern: 'striped', mood: 'charcoal', glyph: '' };
  const plain = (shape) => ({ shape, pattern: 'solid', mood: 'sun', glyph: 'a' });
  expect(computeFusedBead([art, plain('round'), art, plain('bar'), plain('oval')])).toEqual(art);
});
