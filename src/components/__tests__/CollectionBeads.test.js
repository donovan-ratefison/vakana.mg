import React from 'react';
import { Alert, Text, TextInput } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BeadComposer from '../BeadComposer';
import CollectionImportSheet from '../CollectionImportSheet';
import { filterCollectedBeads } from '../CollectionSearch';
import { listBeadPresets } from '../../services/beadPresets';
import { importLot, listCollectedBeads } from '../../services/beadCollection';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../hooks/useKeyboardHeight', () => ({ useKeyboardInset: () => 0 }));
jest.mock('../../utils/haptics', () => ({ hapticPlace: () => {} }));
jest.mock('../../theme', () => ({
  useTheme: () => ({ colors: {}, resolved: 'light' }),
}));
jest.mock('../BeadView', () => () => null);
jest.mock('../../services/beadPresets', () => ({
  listBeadPresets: jest.fn(async () => []),
}));
jest.mock('../../services/beadCollection', () => ({
  importLot: jest.fn(async () => ({ added: 1, known: 0 })),
  listCollectedBeads: jest.fn(),
}));

const collected = (id, name, extra) => ({
  id,
  name,
  variant: '',
  literal: '',
  meaning: '',
  themes: [],
  vintana: [],
  fady: [],
  bead: { shape: `vk:${id}`, pattern: 'striped', mood: 'charcoal', glyph: '' },
  ...extra,
});
const BEADS = [
  collected('red-barrel-1', 'Red Barrel', { variant: 'Striped' }),
  collected('other-2', 'Green Oval', { meaning: 'Prospérité durable' }),
];

const has = (tree, text) =>
  tree.root.findAllByType(Text).some((t) => t.props.children === text);
const byLabel = (tree, label) =>
  tree.root.findAll(
    (n) => n.props.accessibilityLabel === label && n.props.onPress
  )[0];
const byText = (tree, text) => {
  let node = tree.root
    .findAllByType(Text)
    .find((t) => t.props.children === text);
  while (!node.props.onPress) node = node.parent;
  return node;
};
const press = (node) => act(async () => node.props.onPress());

async function open(props) {
  const onSave = jest.fn();
  let tree;
  await act(async () => {
    tree = renderer.create(
      <BeadComposer
        visible
        defaultGlyph="T"
        onSave={onSave}
        onRemove={() => {}}
        onCancel={() => {}}
        {...props}
      />
    );
  });
  return { tree, onSave };
}

beforeEach(() => listCollectedBeads.mockResolvedValue(BEADS));

test('the search ignores accents and case, and reads the meanings', () => {
  const names = (q) => filterCollectedBeads(BEADS, q).map((b) => b.name);
  expect(names('')).toHaveLength(2);
  expect(names('STRÏPED barrel')).toEqual(['Red Barrel']);
  expect(names('prosperite')).toEqual(['Green Oval']);
  expect(names('absent')).toEqual([]);
});

test('no choice, no bead: a titled note that opens and closes the sheet', async () => {
  for (const close of ['Done', 'Close']) {
    const onCancel = jest.fn();
    const { tree, onSave } = await open({ initial: null, onCancel });
    await press(close === 'Done' ? byText(tree, close) : byLabel(tree, close));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
  }
});

test('one choice makes the bead, also when it is the shape of the start', async () => {
  const { tree, onSave } = await open({ initial: null });
  await press(byLabel(tree, 'Circle'));
  expect(onSave).toHaveBeenCalledTimes(1);
  expect(onSave).toHaveBeenLastCalledWith({
    shape: 'round',
    pattern: 'solid',
    mood: 'slate',
    glyph: 'T',
  });
});

test('a bead that is already chosen stays', async () => {
  const { tree, onSave } = await open({ initial: BEADS[0].bead });
  await press(byText(tree, 'Done'));
  expect(onSave).not.toHaveBeenCalled();
});

test('an imported bead is saved with no automatic glyph', async () => {
  const { tree, onSave } = await open({ initial: null });
  await press(byText(tree, 'Collection'));
  await press(byLabel(tree, 'Collected bead'));
  expect(onSave).toHaveBeenLastCalledWith(BEADS[0].bead);
});

test('the sheet opens on the Collection tab for an imported bead, and a facet change makes a round bead', async () => {
  const { tree, onSave } = await open({ initial: BEADS[0].bead });
  expect(listCollectedBeads).toHaveBeenCalled();
  await press(byText(tree, 'My beads'));
  expect(has(tree, '+ Save this bead')).toBe(false);
  await act(async () =>
    tree.root.findByType(TextInput).props.onChangeText('A')
  );
  expect(onSave).toHaveBeenLastCalledWith({
    ...BEADS[0].bead,
    shape: 'round',
    glyph: 'A',
  });
});

test('Reshape hides the tabs', async () => {
  listBeadPresets.mockResolvedValueOnce([
    { id: 1, name: 'Run', shape: 'oval', pattern: 'solid', mood: 'slate', glyph: '' },
  ]);
  const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
  const { tree } = await open({ initial: null });
  expect(has(tree, 'Collection')).toBe(true);
  await act(async () =>
    tree.root
      .findAll((n) => /^Apply saved bead Run/.test(n.props.accessibilityLabel || '') && n.props.onLongPress)[0]
      .props.onLongPress()
  );
  await act(async () => alert.mock.calls[0][2][0].onPress());
  expect(has(tree, 'Reshape a saved bead')).toBe(true);
  expect(has(tree, 'Collection')).toBe(false);
  alert.mockRestore();
});

test('an import writes nothing before the confirmation', async () => {
  const lot = { id: 'l', name: 'Lot', description: '', beads: [
    { id: 'a', name: 'A', variant: '', image: 'data:image/png;base64,AAAA' },
  ] };
  const onImported = jest.fn();
  let tree;
  await act(async () => {
    tree = renderer.create(
      <CollectionImportSheet lot={lot} onImported={onImported} onClose={() => {}} />
    );
  });
  expect(importLot).not.toHaveBeenCalled();
  await press(byText(tree, 'Import 1 bead'));
  expect(importLot).toHaveBeenCalledWith(lot);
  expect(onImported).toHaveBeenCalledWith(lot);
  expect(byText(tree, 'Done')).toBeTruthy();
});
