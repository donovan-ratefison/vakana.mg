// Reader of a `.vakana` file: a lot of beads made in Vakana Studio.
// The format is in docs/architecture/bead-collection.md. The file comes from
// the user: every value is checked here, one invalid value refuses the whole
// file, and unknown fields are dropped. Pure module.

import { PNG_DATA_PREFIX } from './art';
import { ACTION_TYPE_BY_SHAPE, MOOD_BY_KEY, PATTERN_KEYS } from './types';

export const MAX_LOT_BYTES = 40 * 1024 * 1024;
const MAX_BEADS = 200;
const MAX_IMAGE_CHARS = 700000;
const MAX_IMAGE_SIDE = 1024;

// The message is written for the user.
export class LotError extends Error {
  constructor(message) {
    super(message);
    this.name = 'LotError';
  }
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

function text(value, min, max, where) {
  if (typeof value !== 'string' || value.length > max || value.trim().length < min) {
    throw new LotError(`This file is damaged: ${where} is not correct.`);
  }
  return value;
}

function idOf(value, max, where) {
  text(value, 1, max, where);
  if (!/^[a-z0-9-]+$/.test(value)) {
    throw new LotError(`This file is damaged: ${where} is not correct.`);
  }
  return value;
}

function labels(value, where) {
  if (!Array.isArray(value) || value.length > 20) {
    throw new LotError(`This file is damaged: ${where} is not correct.`);
  }
  return value.map((v) => text(v, 0, 100, where));
}

// The header of the PNG gives its real size: a small file can hold an image
// that is too large for the memory of the phone.
function isSquarePng(base64) {
  if (base64.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return false;
  const head = atob(base64.slice(0, 32));
  if (head.length < 24 || !head.startsWith('\x89PNG\r\n\x1a\n') || head.slice(12, 16) !== 'IHDR') {
    return false;
  }
  const uint32 = (at) =>
    [0, 1, 2, 3].reduce((sum, i) => sum * 256 + head.charCodeAt(at + i), 0);
  const side = uint32(16);
  return side > 0 && side <= MAX_IMAGE_SIDE && side === uint32(20);
}

function image(value, where) {
  if (
    typeof value !== 'string' ||
    value.length > MAX_IMAGE_CHARS ||
    !value.startsWith(PNG_DATA_PREFIX) ||
    !isSquarePng(value.slice(PNG_DATA_PREFIX.length))
  ) {
    throw new LotError(`This file is damaged: ${where} is not correct.`);
  }
  return value;
}

// Optional: the first lots do not have it.
function holeOf(value, where) {
  if (value === undefined) return null;
  const ok =
    Array.isArray(value) && value.length === 2 && value.every((v) => typeof v === 'number' && v >= 0 && v <= 1);
  if (!ok) throw new LotError(`This file is damaged: ${where} is not correct.`);
  return value;
}

function parseBead(raw, index) {
  const n = index + 1;
  if (!isObject(raw)) throw new LotError(`This file is damaged: bead ${n} is not correct.`);
  const at = (field) => `the ${field} of bead ${n}`;
  const { shape, pattern, mood } = isObject(raw.fallback) ? raw.fallback : {};
  if (
    !Object.hasOwn(ACTION_TYPE_BY_SHAPE, shape) ||
    !PATTERN_KEYS.includes(pattern) ||
    !Object.hasOwn(MOOD_BY_KEY, mood)
  ) {
    throw new LotError(`This file is damaged: ${at('replacement bead')} is not correct.`);
  }
  return {
    id: idOf(raw.id, 100, at('id')),
    name: text(raw.name, 1, 200, at('name')),
    variant: text(raw.variant, 0, 200, at('variant')),
    literal: text(raw.literal, 0, 5000, at('literal meaning')),
    meaning: text(raw.meaning, 0, 5000, at('meaning')),
    description: text(raw.description, 0, 5000, at('description')),
    usage: text(raw.usage, 0, 5000, at('usage')),
    themes: labels(raw.themes, at('list of themes')),
    vintana: labels(raw.vintana, at('list of destinies')),
    fady: labels(raw.fady, at('list of fady')),
    image: image(raw.image, at('image')),
    hole: holeOf(raw.hole, at('hole')),
    fallback: { shape, pattern, mood },
  };
}

export function parseLot(source) {
  let raw = null;
  try {
    raw = JSON.parse(String(source).replace(/^\uFEFF/, ''));
  } catch {
    // Same refusal as a value that is not a lot.
  }
  if (!isObject(raw) || raw.format !== 'vakana-lot') {
    throw new LotError('This file is not a lot of beads. Choose a .vakana file from Vakana Studio.');
  }
  if (raw.version !== 1) {
    throw new LotError('This version of Vakana cannot read this file. Update Vakana, then try again.');
  }
  if (!Array.isArray(raw.beads) || !raw.beads.length) {
    throw new LotError('This file contains no beads.');
  }
  if (raw.beads.length > MAX_BEADS) {
    throw new LotError(`This file contains more than ${MAX_BEADS} beads.`);
  }
  const lot = {
    id: idOf(raw.id, 80, 'the id of the lot'),
    name: text(raw.name, 1, 200, 'the name of the lot'),
    description: text(raw.description, 0, 2000, 'the description of the lot'),
    beads: raw.beads.map(parseBead),
  };
  if (new Set(lot.beads.map((b) => b.id)).size !== lot.beads.length) {
    throw new LotError('This file is damaged: two beads have the same id.');
  }
  return lot;
}
