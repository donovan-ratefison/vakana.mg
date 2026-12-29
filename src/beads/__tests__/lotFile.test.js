import { LotError, parseLot } from '../lotFile';
import { makeLot, PNG } from './lotFixture';

const parse = (lot) => parseLot(JSON.stringify(lot));
const withBead = (over) => {
  const lot = makeLot();
  Object.assign(lot.beads[0], over);
  return lot;
};
// The same PNG with a different size in its header.
const png = (w, h) => {
  const bytes = atob(PNG.split(',')[1]);
  const uint32 = (v) => String.fromCharCode(v >>> 24, (v >> 16) & 255, (v >> 8) & 255, v & 255);
  return `data:image/png;base64,${btoa(bytes.slice(0, 16) + uint32(w) + uint32(h) + bytes.slice(24))}`;
};

describe('parseLot', () => {
  it('reads a valid lot and drops the unknown fields', () => {
    const lot = makeLot();
    lot.author = 'x';
    lot.beads[0].sources = ['x'];
    const { format, version, ...expected } = makeLot();
    expected.beads = expected.beads.map((b) => ({ ...b, hole: null }));
    expect(parse(lot)).toEqual(expected);
    expect(parseLot(`\uFEFF${JSON.stringify(makeLot())}`)).toEqual(expected);
  });

  it('reads the place of the hole, and refuses a place out of the image', () => {
    expect(parse(withBead({ hole: [0.8, 0.5] })).beads[0].hole).toEqual([0.8, 0.5]);
    for (const hole of [[2, 0.5], [0.5], ['0', 0], null, '0.5']) {
      expect(() => parse(withBead({ hole }))).toThrow('the hole of bead 1');
    }
  });

  it('accepts an image of 256 pixels', () => {
    expect(parse(withBead({ image: png(256, 256) })).beads).toHaveLength(2);
  });

  it.each([
    ['text that is not JSON', '{'],
    ['a value that is not an object', '[]'],
    ['a different format', JSON.stringify({ ...makeLot(), format: 'zip' })],
    ['a newer version', JSON.stringify({ ...makeLot(), version: 2 })],
    ['no beads', JSON.stringify({ ...makeLot(), beads: [] })],
    [
      'more than 200 beads',
      JSON.stringify({ ...makeLot(), beads: Array(201).fill(makeLot().beads[0]) }),
    ],
    ['a lot id with a quote', JSON.stringify({ ...makeLot(), id: "a'b" })],
    ['a lot with no name', JSON.stringify({ ...makeLot(), name: ' ' })],
    [
      'two beads with the same id',
      JSON.stringify({ ...makeLot(), beads: Array(2).fill(makeLot().beads[0]) }),
    ],
  ])('refuses %s', (_, source) => {
    expect(() => parseLot(source)).toThrow(LotError);
  });

  it.each([
    ['an id with a capital letter', { id: 'Abc' }],
    ['an id that is too long', { id: 'a'.repeat(101) }],
    ['a name that is not text', { name: 3 }],
    ['a meaning that is too long', { meaning: 'a'.repeat(5001) }],
    ['a missing field', { usage: undefined }],
    ['themes that are not a list', { themes: 'a' }],
    ['a list that is too long', { fady: Array(21).fill('a') }],
    ['a label that is not text', { vintana: [{}] }],
    ['an unknown shape', { fallback: { shape: 'vk:x', pattern: 'solid', mood: 'sun' } }],
    ['a shape from the prototype', { fallback: { shape: 'constructor', pattern: 'solid', mood: 'sun' } }],
    ['no replacement bead', { fallback: null }],
    ['an outside image', { image: 'https://example.com/a.png' }],
    ['an SVG image', { image: 'data:image/svg+xml;base64,AAAA' }],
    ['an image that closes the attribute', { image: `${PNG}"/><script>` }],
    ['an image that is not a PNG', { image: `data:image/png;base64,${'A'.repeat(40)}` }],
    ['an image with a size of zero', { image: png(0, 0) }],
    ['an image that is not square', { image: png(256, 128) }],
    ['an image with a very large size', { image: png(30000, 30000) }],
    ['an image that is too long', { image: PNG + 'A'.repeat(700000) }],
  ])('refuses a bead with %s', (_, over) => {
    expect(() => parse(withBead(over))).toThrow(LotError);
  });
});
