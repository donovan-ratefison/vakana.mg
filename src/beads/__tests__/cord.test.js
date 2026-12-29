import { cordLayers, hang, slack } from '../cord';

describe('cord', () => {
  it('hangs between its two ends, and is straight with no sag', () => {
    const points = hang(0, 60, 10, slack(60));
    expect(points[0]).toEqual([0, 10]);
    expect(points.at(-1)).toEqual([60, 10]);
    expect(Math.max(...points.map(([, y]) => y))).toBeCloseTo(10 + slack(60), 0);
    for (const [, y] of hang(0, 60, 10, 0)) expect(y).toBeCloseTo(10);
  });

  it('gives paths with real numbers, for a short cord and a long one', () => {
    for (const length of [0, 1, 10, 400])
      for (const { d } of cordLayers(hang(0, length, 5, slack(length)), 4, '#aabbcc')) {
        expect(d).toMatch(/^M/);
        expect(d).not.toMatch(/NaN|Infinity/);
      }
  });
});
