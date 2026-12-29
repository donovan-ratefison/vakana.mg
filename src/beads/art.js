// Registry of the images of the collected beads (docs/architecture/
// bead-collection.md). A collected bead is stored by value like any other
// bead, with `shape = 'vk:' + id`. The image is not in the row: the renderers
// find it here. Pure module: no React, no database. services/beadCollection.js
// fills it.

export const ART_PREFIX = 'vk:';
export const PNG_DATA_PREFIX = 'data:image/png;base64,';

let registry = new Map();

export function artShape(id) {
  return ART_PREFIX + id;
}

export function isArtShape(shape) {
  return typeof shape === 'string' && shape.startsWith(ART_PREFIX);
}

// `beads` is an iterable of { id, name, variant, image, hole, fallback }. A restored
// database is user content: an image that is not an inline PNG is dropped, so
// that no renderer can load an outside address.
export function addArt(beads) {
  for (const { id, name, variant, image, hole, fallback } of beads) {
    registry.set(artShape(id), {
      name,
      variant: variant || '',
      uri: String(image || '').startsWith(PNG_DATA_PREFIX) ? image : '',
      // [x, y], parts of the image: the right end of the bead at the
      // height of the cord, or the hole of a pendant.
      // null: an old lot, with a bead that is not from the side.
      hole: hole || null,
      fallbackShape: fallback?.shape || 'round',
    });
  }
}

export function setArt(beads) {
  registry = new Map();
  addArt(beads);
}

export function getArt(shape) {
  return registry.get(shape) || null;
}

// The shape that the renderers draw: a collected bead with no image becomes a
// normal bead. Every other shape is returned as it is.
export function drawnShape(shape) {
  if (!isArtShape(shape)) return shape;
  const art = getArt(shape);
  return art?.uri ? shape : art?.fallbackShape || 'round';
}

// "Red Barrel (Striped)" for a collected bead, null for the other shapes.
export function artLabel(shape) {
  if (!isArtShape(shape)) return null;
  const art = getArt(shape);
  if (!art) return 'Collected bead';
  return art.variant ? `${art.name} (${art.variant})` : art.name;
}

// A pendant hangs under its hole. The hole of the other beads is at mid-height.
export function isPendantArt(art) {
  return !!art?.hole && Math.abs(art.hole[1] - 0.5) > 0.05;
}
