import React from 'react';
import { Image } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import BeadView from '../../components/BeadView';
import { setArt } from '../art';
import { makeLot, PNG } from './lotFixture';

jest.mock('../../theme', () => ({
  useTheme: () => ({ colors: {}, resolved: 'light' }),
}));

const bead = { shape: 'vk:red-barrel-1', pattern: 'striped', mood: 'charcoal', glyph: '' };

function render(size) {
  let tree;
  act(() => {
    tree = renderer.create(<BeadView bead={bead} size={size} faded marked hasComments />);
  });
  return tree;
}

it('draws the image of a collected bead, with its name', () => {
  setArt(makeLot().beads);
  const small = render(18).root.findAllByType(Image);
  expect(small).toHaveLength(1);
  expect(small[0].props).toMatchObject({
    source: { uri: PNG },
    accessibilityLabel: 'Red Barrel (Striped)',
  });
  // A big bead also has its cast.
  expect(render(64).root.findAllByType(Image)).toHaveLength(2);
});

it('draws a normal bead when the image is missing', () => {
  setArt([]);
  for (const size of [18, 64]) {
    const tree = render(size);
    expect(tree.root.findAllByType(Image)).toHaveLength(0);
    expect(tree.toJSON()).not.toBeNull();
  }
});
