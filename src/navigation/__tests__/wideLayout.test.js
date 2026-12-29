import fs from 'fs';
import React from 'react';
import 'react-native-gesture-handler/jestSetup';
import { Alert, Dimensions, StyleSheet, Text, TextInput, View } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AppNavigator, { navigationRef } from '../AppNavigator';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-reanimated', () => ({}));
jest.mock('expo-audio', () => ({}));
jest.mock('react-native-zip-archive', () => ({}));
jest.mock('../../components/QuickVoiceModal', () => () => null);
jest.mock('../../components/VoiceRecorder', () => () => null);
jest.mock('react-native-keyboard-controller', () => ({
  KeyboardEvents: { addListener: () => ({ remove: () => {} }) },
  KeyboardController: {},
}));
jest.mock('../../theme', () => {
  const colors = { background: '#ffffff', primary: '#000000' };
  return { useTheme: () => ({ colors, resolved: 'light' }) };
});

// A database with two notes and no thread. It records each write.
const mockWrites = [];
jest.mock('../../database/db', () => {
  const note = (id, title) => ({
    id, title, content: '', date: '2026-01-02', created_at: '2026-01-02 08:00:00',
    updated_at: '2026-01-02 08:00:00', highlight_tier: 0, is_private: 0,
  });
  const notes = [note(1, 'First note'), note(2, 'Second note')];
  const db = {
    getAllAsync: async (sql) => (/FROM entries\s+ORDER BY date DESC/.test(sql) ? notes : []),
    getFirstAsync: async (sql, params) => {
      if (/\* FROM threads/.test(sql)) return { id: 7, name: 'Old name', kind: 'user' };
      return /\* FROM entries/.test(sql) ? notes.find((n) => n.id === params[0]) : null;
    },
    runAsync: async (sql, params) => {
      mockWrites.push({ sql, params });
      return { lastInsertRowId: 3 };
    },
    execAsync: async () => {},
    withTransactionAsync: async (run) => run(),
  };
  return { getDb: () => db };
});

const setWidth = (width) =>
  Dimensions.set({
    window: { width, height: 900, scale: 1, fontScale: 1 },
    screen: { width, height: 900, scale: 1, fontScale: 1 },
  });
const settle = (ms = 400) => act(async () => jest.advanceTimersByTimeAsync(ms));
const names = () => navigationRef.getRootState().routes.map((r) => r.name);
const texts = (tree) =>
  tree.root.findAllByType(Text).map((t) => [t.props.children].flat().join(''));
const labels = (tree, label) =>
  tree.root.findAll((n) => n.props.accessibilityLabel === label && n.props.onPress);
const pressText = async (tree, text) => {
  let node = tree.root
    .findAllByType(Text)
    .find((t) => [t.props.children].flat().join('') === text);
  while (!node.props.onPress) node = node.parent;
  await act(async () => node.props.onPress());
  await settle();
};
const pressLabel = async (tree, label) => {
  await act(async () => labels(tree, label)[0].props.onPress());
  await settle();
};
const isHidden = (node) => {
  for (let n = node; n; n = n.parent) if (n.props['aria-hidden'] === true) return true;
  return false;
};
const noteRow = (tree) =>
  tree.root.findAllByType(Text).find((t) => [t.props.children].flat().join('') === 'Second note');

let tree = null;
const mount = async (width) => {
  setWidth(width);
  await act(async () => {
    tree = renderer.create(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width, height: 900 },
          insets: { top: 0, right: 0, bottom: 0, left: 0 },
        }}
      >
        <AppNavigator />
      </SafeAreaProvider>
    );
  });
  await settle();
};

beforeEach(() => {
  jest.useFakeTimers();
  mockWrites.length = 0;
});
afterEach(async () => {
  if (tree) await act(async () => tree.unmount());
  tree = null;
  jest.useRealTimers();
});

test('the library still has the file that CardA11yWrapper replaces', () => {
  const dir = 'node_modules/@react-navigation/stack/lib/module/views/Stack/';
  expect(fs.existsSync(`${dir}CardA11yWrapper.js`)).toBe(true);
  expect(fs.readFileSync(`${dir}CardContainer.js`, 'utf8')).toContain('"./CardA11yWrapper.js"');
});

test('a phone keeps the bottom navigation and has no side menu', async () => {
  await mount(390);
  expect(labels(tree, 'Beads view').length).toBeGreaterThan(0);
  expect(labels(tree, 'New note')).toHaveLength(0);
  await pressText(tree, 'First note');
  expect(names()).toEqual(['Home', 'EntryEditor']);
  expect(isHidden(noteRow(tree))).toBe(true);
});

test('desktop: the list stays in use, and a second note replaces the first', async () => {
  await mount(1440);
  expect(labels(tree, 'Beads view')).toHaveLength(0);
  for (const label of ['Beads', 'Calendar', 'Threads', 'New note', 'Quick photo', 'Quick voice note', 'Collection', 'Settings']) {
    expect(labels(tree, label).length).toBeGreaterThan(0);
  }
  expect(texts(tree)).toContain('Select a note, or write a new one.');

  await pressText(tree, 'First note');
  expect(texts(tree)).not.toContain('Select a note, or write a new one.');
  expect(isHidden(noteRow(tree))).toBe(false);
  await pressText(tree, 'Second note');
  expect(names()).toEqual(['Home', 'EntryEditor']);
  expect(navigationRef.getCurrentRoute().params).toEqual({ entryId: 2 });
});

test('the text typed just before the replace is saved', async () => {
  await mount(1440);
  await pressLabel(tree, 'New note');
  const body = tree.root.findAllByType(TextInput).find((i) => i.props.multiline);
  await act(async () => body.props.onChangeText('Unsaved words'));
  await pressText(tree, 'Second note'); // before the 1 s debounce
  await settle(1000);
  const insert = mockWrites.find((w) => /INSERT INTO entries/.test(w.sql));
  expect(insert.params).toContain('Unsaved words');
  expect(navigationRef.getCurrentRoute().params).toEqual({ entryId: 2 });
});

test('the thread name typed just before the replace is saved', async () => {
  await mount(1440);
  await act(async () => navigationRef.navigate('ThreadDetail', { threadId: 7 }));
  await settle();
  const name = tree.root.findAllByType(TextInput).find((i) => i.props.value === 'Old name');
  await act(async () => name.props.onChangeText('New name'));
  await pressText(tree, 'Second note'); // before the 1 s debounce
  const update = mockWrites.find((w) => /UPDATE threads/.test(w.sql));
  expect(update.params).toEqual(['New name', '', 7]);
});

test('a resize keeps the open screen and its text', async () => {
  await mount(1440);
  await pressLabel(tree, 'New note');
  const { key } = navigationRef.getCurrentRoute();
  // The title: a body with no focus shows as rendered text, not as a field.
  const field = () => tree.root.findAllByType(TextInput).find((i) => i.props.placeholder === 'Title');
  await act(async () => field().props.onChangeText('Kept words'));
  for (const width of [820, 390, 1440]) {
    await act(async () => setWidth(width));
    expect(field().props.value).toBe('Kept words');
    expect(navigationRef.getCurrentRoute().key).toBe(key);
  }
});

test('tablet: the detail covers the list, and the menu closes it', async () => {
  await mount(820);
  await pressLabel(tree, 'Settings');
  expect(names()).toEqual(['Home', 'Settings']);
  expect(isHidden(noteRow(tree))).toBe(true);
  expect(isHidden(labels(tree, 'Beads')[0])).toBe(false);
  await pressLabel(tree, 'Beads');
  expect(names()).toEqual(['Home']);
  expect(isHidden(noteRow(tree))).toBe(false);
});

test('an unsaved thread form asks before the list replaces it', async () => {
  const ask = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  await mount(1440);
  await pressLabel(tree, 'Threads');
  await pressLabel(tree, 'New thread');
  expect(names()).toEqual(['Home', 'ThreadComposer']);
  const name = tree.root.findAllByType(TextInput).find((i) => /name/i.test(i.props.placeholder) && !/search/i.test(i.props.placeholder));
  await act(async () => name.props.onChangeText('My thread'));
  await pressLabel(tree, 'New note');
  expect(names()).toEqual(['Home', 'ThreadComposer']);
  await act(async () => ask.mock.calls[0][2][1].onPress());
  expect(names()).toEqual(['Home', 'EntryEditor']);
  ask.mockRestore();
});

// Yoga (Android, iOS) gives a base width of 0 to a view with `flex: 1`, also
// when it has a width. The browser does not, so only this test sees the fault.
test.each([[800, 724], [1440, 420]])('at %i px, the list pane has its own width of %i px', async (width, pane) => {
  await mount(width);
  const styles = tree.root.findAllByType(View).map((v) => StyleSheet.flatten(v.props.style) || {});
  const [list] = styles.filter((style) => style.width === pane);
  expect(list).toBeDefined();
  expect(list.flex).toBeUndefined();
  expect(list.flexBasis).toBeUndefined();
});
