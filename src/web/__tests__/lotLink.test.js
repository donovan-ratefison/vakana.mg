import { gzipSync } from 'zlib';
import { Blob as NodeBlob, Buffer } from 'buffer';
import { LotError, parseLot } from '../../beads/lotFile';
import { makeLot } from '../../beads/__tests__/lotFixture';
import { decodeLotLink, MAX_LINK_CHARS, putBackLotLink, watchLotLink } from '../lotLink';

const encode = (text) => gzipSync(text).toString('base64url');

describe('decodeLotLink', () => {
  const nativeBlob = global.Blob;
  // React Native replaces the Blob of the platform.
  beforeAll(() => {
    global.Blob = NodeBlob;
  });
  afterAll(() => {
    global.Blob = nativeBlob;
  });

  it('reads a lot, with the checks of a file', async () => {
    const text = JSON.stringify(makeLot());
    expect(await decodeLotLink(encode(text))).toEqual(parseLot(text));
  });

  it('refuses a lot that is not valid', async () => {
    await expect(decodeLotLink(encode('{"format":"zip"}'))).rejects.toThrow(LotError);
  });

  it.each([
    ['no data', ''],
    ['text that is not base64', '%%%'],
    ['data that is not gzip', 'AAAA'],
    ['data that is cut', encode(JSON.stringify(makeLot())).slice(0, 80)],
  ])('refuses %s', async (_, data) => {
    await expect(decodeLotLink(data)).rejects.toThrow();
  });

  it('refuses a link that is too long', async () => {
    await expect(decodeLotLink('A'.repeat(MAX_LINK_CHARS + 1))).rejects.toThrow('too large');
  });

  it('stops when the output is too large', async () => {
    const bomb = encode(Buffer.alloc(4 * 1024 * 1024, 32));
    expect(bomb.length).toBeLessThan(10000);
    await expect(decodeLotLink(bomb, 1024 * 1024)).rejects.toThrow('too large');
  });
});

describe('watchLotLink', () => {
  const saved = global.window;
  let listeners;
  beforeEach(() => {
    listeners = {};
    const location = { hash: '#lot=abc', pathname: '/', search: '?a=1' };
    global.window = {
      location,
      history: {
        state: null,
        replaceState: jest.fn((_state, _title, url) => {
          location.hash = url.includes('#') ? url.slice(url.indexOf('#')) : '';
        }),
      },
      addEventListener: (type, fn) => (listeners[type] = fn),
      removeEventListener: (type) => delete listeners[type],
    };
  });
  afterEach(() => {
    global.window = saved;
  });

  it('takes the data out of the address, at the start and at each change', () => {
    const onData = jest.fn();
    const stop = watchLotLink(onData);
    expect(onData).toHaveBeenLastCalledWith('abc');
    expect(window.history.replaceState).toHaveBeenLastCalledWith(null, '', '/?a=1');

    window.location.hash = '#lot=def';
    listeners.hashchange();
    expect(onData).toHaveBeenLastCalledWith('def');
    expect(window.location.hash).toBe('');

    window.location.hash = '#other';
    listeners.hashchange();
    expect(onData).toHaveBeenCalledTimes(2);
    expect(window.location.hash).toBe('#other');

    stop();
    expect(listeners.hashchange).toBeUndefined();
  });

  it('gives the data to the next page after a reload', () => {
    putBackLotLink('abc');
    const onData = jest.fn();
    watchLotLink(onData);
    expect(onData).toHaveBeenCalledWith('abc');
  });
});
