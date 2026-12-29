import { addArt, artLabel, drawnShape, getArt, isPendantArt, setArt } from '../art';
import { beadOuterWidth, renderBeadSvg, renderChainSvg } from '../svg';
import { makeLot, PNG } from './lotFixture';

const SHAPE = 'vk:red-barrel-1';
const bead = { shape: SHAPE, pattern: 'striped', mood: 'charcoal', glyph: '' };

beforeEach(() => setArt(makeLot().beads));

describe('registry', () => {
  it('gives the image and the name of a collected bead', () => {
    expect(getArt(SHAPE)).toEqual({
      name: 'Red Barrel',
      variant: 'Striped',
      uri: PNG,
      hole: null,
      fallbackShape: 'bar',
    });
    expect(artLabel(SHAPE)).toBe('Red Barrel (Striped)');
    expect(artLabel('vk:blue-round-2')).toBe('Blue Round');
    expect(artLabel('vk:gone')).toBe('Collected bead');
    expect(artLabel('round')).toBeNull();
  });

  it('adds beads, and setArt replaces all of them', () => {
    addArt([{ id: 'new', name: 'New', image: PNG }]);
    expect(getArt('vk:new')).not.toBeNull();
    expect(getArt(SHAPE)).not.toBeNull();
    setArt([]);
    expect(getArt(SHAPE)).toBeNull();
  });

  it('draws a replacement shape when there is no image', () => {
    addArt([{ id: 'red-barrel-1', name: 'T', image: 'https://example.com/a.png', fallback: { shape: 'bar' } }]);
    expect(drawnShape(SHAPE)).toBe('bar');
    expect(beadOuterWidth(SHAPE, 10)).toBe(16);
    expect(drawnShape('vk:gone')).toBe('round');
    expect(drawnShape('oval')).toBe('oval');
  });
});

describe('SVG', () => {
  it('holds the image of a collected bead', () => {
    const svg = renderBeadSvg(bead);
    expect(svg).toContain(`xlink:href="${PNG}"`);
    expect(svg).not.toContain('<rect');
  });

  it('draws a normal bead, with no outside address, when the image is not valid', () => {
    addArt([{ id: 'red-barrel-1', name: 'T', image: 'https://example.com/a.png' }]);
    const svg = renderBeadSvg(bead);
    expect(svg).not.toContain('<image');
    expect(svg).not.toContain('example.com');
    expect(svg).toContain('<rect');
  });

  it('escapes the image', () => {
    addArt([{ id: 'red-barrel-1', name: 'T', image: `${PNG}"/><script>` }]);
    expect(renderBeadSvg(bead)).not.toContain('<script>');
  });

  it('puts the hole of a pendant on the cord of a chain', () => {
    const [first] = makeLot().beads;
    addArt([{ ...first, hole: [0.75, 0.25] }]); // a pendant: its hole is above the middle
    expect(isPendantArt(getArt(SHAPE))).toBe(true);
    const svg = renderChainSvg([bead], { size: 40, threadColor: '#123456' });
    expect(svg).toContain('translate(0 10)');
    expect(svg.indexOf('<path')).toBeLessThan(svg.indexOf('<image'));
    expect(renderBeadSvg(bead)).not.toContain('<path');
  });

  it('writes an image one time in a chain', () => {
    const svg = renderChainSvg([bead, { ...bead, shape: 'round' }, bead, { ...bead, shape: 'vk:blue-round-2' }]);
    expect(svg.match(/<image /g)).toHaveLength(2);
    const id = /<image [^>]*? id="([^"]+)"/.exec(svg)[1];
    expect(svg.match(/<use /g)).toHaveLength(1);
    expect(svg).toContain(`xlink:href="#${id}"`);
  });
});
