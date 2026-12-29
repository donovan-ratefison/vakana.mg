import { layoutFor } from '../useLayout';
import { sheetLayoutFor } from '../useSheetLayout';
import { shortcutFor } from '../useShortcuts';

test('the kind of layout and its panes follow the width', () => {
  expect(layoutFor(699)).toMatchObject({ kind: 'phone', wide: false, listWidth: 699, paneLeft: 0 });
  expect(layoutFor(700)).toMatchObject({ kind: 'tablet', listWidth: 624, paneLeft: 76, paneWidth: 624 });
  expect(layoutFor(1099).kind).toBe('tablet');
  expect(layoutFor(1100)).toMatchObject({ kind: 'desktop', listWidth: 420, paneLeft: 640, paneWidth: 460 });
  expect(layoutFor(820, 30)).toMatchObject({ menuWidth: 106, listWidth: 714, paneLeft: 106 });
});

test('a sheet is a dialog from 700 px', () => {
  expect(sheetLayoutFor(699).sheet).toBeUndefined();
  expect(sheetLayoutFor(700).sheet.maxWidth).toBe(560);
});

test('the shortcuts do nothing in a field, with a modifier or under a sheet', () => {
  const key = (k, more) => ({ key: k, target: { closest: () => null }, ...more });
  const field = { target: { closest: () => ({}) } };
  expect(shortcutFor(key('n'), false)).toBe('new');
  expect(shortcutFor(key('/'), false)).toBe('search');
  expect(shortcutFor(key('Escape'), false)).toBe('back');
  expect(shortcutFor(key('Escape', field), false)).toBe('back');
  expect(shortcutFor(key('n', field), false)).toBeNull();
  expect(shortcutFor(key('n', { ctrlKey: true }), false)).toBeNull();
  expect(shortcutFor(key('n'), true)).toBeNull();
  expect(shortcutFor(key('Escape'), true)).toBeNull();
});
