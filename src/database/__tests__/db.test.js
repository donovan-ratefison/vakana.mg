import * as SQLite from 'expo-sqlite';
import { closeDatabase, getDb, initDatabase } from '../db';
import { getCurrentVault } from '../../utils/vaults';
import { getArt } from '../../beads/art';
import { importLot } from '../../services/beadCollection';
import { makeLot } from '../../beads/__tests__/lotFixture';

jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-file-system/legacy', () => ({}));
jest.mock('../../utils/vaults', () => ({
  getCurrentVault: jest.fn(),
  DEFAULT_DB_FILENAME: 'journal.db',
}));

const sqlite = process.getBuiltinModule?.('node:sqlite');

(sqlite ? describe : describe.skip)('initDatabase', () => {
  let files;
  beforeEach(() => {
    files = {};
    SQLite.openDatabaseAsync.mockImplementation(async (name) => {
      const raw = (files[name] ||= new sqlite.DatabaseSync(':memory:'));
      return {
        execAsync: async (sql) => raw.exec(sql),
        getAllAsync: async (sql, p = []) => raw.prepare(sql).all(...p),
        runAsync: async (sql, p = []) => raw.prepare(sql).run(...p),
        withTransactionAsync: async (task) => task(),
        closeAsync: async () => {},
      };
    });
  });
  afterEach(async () => {
    await closeDatabase();
    jest.restoreAllMocks();
  });

  const open = async (dbFilename) => {
    getCurrentVault.mockResolvedValue({ dbFilename });
    await initDatabase();
  };

  it('loads the images of the vault that it opens, and only them', async () => {
    await open('a.db');
    await importLot(makeLot());
    await open('b.db');
    expect(getArt('vk:blue-round-2')).toBeNull();
    await open('a.db');
    expect(getArt('vk:blue-round-2')).not.toBeNull();
  });

  it('opens the journal when the images cannot be read', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    files['c.db'] = new sqlite.DatabaseSync(':memory:');
    files['c.db'].exec('CREATE TABLE collected_beads (id TEXT PRIMARY KEY)');
    await open('c.db');
    expect(getDb()).not.toBeNull();
    expect(warn).toHaveBeenCalledWith('[vakana:db.loadBeadArt]', expect.any(String));
  });
});
