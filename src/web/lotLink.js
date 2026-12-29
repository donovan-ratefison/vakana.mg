// Web only. Vakana Studio sends a lot of beads in the address of the app:
// `#lot=<data>`. `<data>` is base64url, without padding, of the gzip of a
// `.vakana` file. The contract is in docs/architecture/bead-collection.md.
import { LotError, MAX_LOT_BYTES, parseLot } from '../beads/lotFile';

const PREFIX = '#lot=';
export const MAX_LINK_CHARS = 1000000;

// Calls `onData` with the data of the address, now and at each change of it.
// The data leaves the address (and the history) at once.
export function watchLotLink(onData) {
  const read = () => {
    const { hash, pathname, search } = window.location;
    if (!hash.startsWith(PREFIX)) return;
    window.history.replaceState(window.history.state, '', pathname + search);
    onData(hash.slice(PREFIX.length));
  };
  read();
  window.addEventListener('hashchange', read);
  return () => window.removeEventListener('hashchange', read);
}

// Before a reload of the page: the next page reads the data again.
// replaceState sends no hashchange event.
export function putBackLotLink(data) {
  window.history.replaceState(window.history.state, '', PREFIX + data);
}

const tooLarge = () =>
  new LotError('This lot is too large for a link. In Vakana Studio, save a .vakana file, then import it.');

// Returns a checked lot. Throws a LotError, or the error of the decoder.
// The output is counted while it comes: a small link can hold a very large file.
export async function decodeLotLink(data, maxBytes = MAX_LOT_BYTES) {
  if (data.length > MAX_LINK_CHARS) throw tooLarge();
  const bytes = Uint8Array.from(
    atob(data.replace(/-/g, '+').replace(/_/g, '/')),
    (c) => c.charCodeAt(0)
  );
  const reader = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream('gzip'))
    .getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      reader.cancel().catch(() => {});
      throw tooLarge();
    }
    text += decoder.decode(value, { stream: true });
  }
  return parseLot(text + decoder.decode());
}
