// Tests only: a valid lot of two beads, as Vakana Studio writes it.

// A real PNG of 1 × 1 pixel.
export const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

const bead = (id, name, variant) => ({
  id,
  name,
  variant,
  literal: 'a small barrel',
  meaning: 'plenty',
  description: '',
  usage: '',
  themes: ['Prospérité'],
  vintana: ['Destiny one'],
  fady: [],
  image: PNG,
  fallback: { shape: 'bar', pattern: 'striped', mood: 'charcoal' },
});

export const makeLot = (id = 'decouverte', beads) => ({
  format: 'vakana-lot',
  version: 1,
  id,
  name: 'Découverte',
  description: '',
  beads: beads || [bead('red-barrel-1', 'Red Barrel', 'Striped'), bead('blue-round-2', 'Blue Round', '')],
});
