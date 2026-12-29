import React from 'react';
import { Platform } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import PinKeypad from '../PinKeypad';

jest.mock('@expo/vector-icons', () => ({ Ionicons: () => null }));
jest.mock('../../utils/haptics', () => ({ hapticTap: () => {} }));
jest.mock('../../theme', () => ({ useTheme: () => ({ colors: {} }) }));

const { OS } = Platform;
const { addEventListener, removeEventListener } = window;
let listeners;
let onDigit;
let onBackspace;

beforeEach(() => {
  Platform.OS = 'web';
  listeners = new Set();
  window.addEventListener = (_, fn) => listeners.add(fn);
  window.removeEventListener = (_, fn) => listeners.delete(fn);
  onDigit = jest.fn();
  onBackspace = jest.fn();
});
afterEach(() => {
  Platform.OS = OS;
  Object.assign(window, { addEventListener, removeEventListener });
});

const type = (key, over) =>
  act(async () =>
    listeners.forEach((fn) => fn({ key, code: '', preventDefault: () => {}, ...over }))
  );
const keypad = (props) => (
  <PinKeypad onDigit={onDigit} onBackspace={onBackspace} {...props} />
);
const mount = async (props) => {
  let tree;
  await act(async () => {
    tree = renderer.create(keypad(props));
  });
  return tree;
};

test('the physical keyboard gives digits and Backspace, one time each', async () => {
  await mount();
  await type('7');
  await type('&', { code: 'Digit1' }); // AZERTY
  await type('Backspace');
  expect(onDigit.mock.calls).toEqual([['7'], ['1']]);
  expect(onBackspace).toHaveBeenCalledTimes(1);
});

test('the other keys, the shortcuts and the text fields are ignored', async () => {
  await mount();
  await type('a', { code: 'KeyA' });
  await type('1', { ctrlKey: true });
  await type('1', { repeat: true });
  await type('1', { target: { tagName: 'INPUT' } });
  expect(onDigit).not.toHaveBeenCalled();
});

test('no listener while disabled, after the unmount, or on native', async () => {
  const tree = await mount();
  expect(listeners.size).toBe(1);
  await act(async () => tree.update(keypad({ disabled: true })));
  expect(listeners.size).toBe(0);
  await act(async () => tree.update(keypad()));
  expect(listeners.size).toBe(1);
  await act(async () => tree.unmount());
  expect(listeners.size).toBe(0);
  Platform.OS = 'android';
  await mount();
  expect(listeners.size).toBe(0);
});
