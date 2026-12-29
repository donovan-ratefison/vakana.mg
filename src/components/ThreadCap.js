import React, { useMemo } from 'react';
import { View } from 'react-native';
import Cord from './Cord';
import { curve } from '../beads/cord';

// A loose tail before the first bead ('left') or after the last bead
// ('right'): the cord leaves the bead, falls, and ends in a few loose fibers.
// It reads as "the chain begins / ends here", not as a clasp.
export default function ThreadCap({ side, size = 26, color, thickness = 1.5 }) {
  const W = Math.max(10, size * 0.42);
  const H = Math.max(8, size * 0.45);
  const { points, hairs } = useMemo(() => {
    const y = H / 2;
    const fall = Math.max(9, size * 0.42);
    const x = (v) => (side === 'left' ? W - v : v);
    const [tipX, tipY] = [W * 0.78, y + fall];
    return {
      points: curve([x(0), y], [x(W * 0.62), y - 1], [x(W * 0.98), y + fall * 0.35], [x(tipX), tipY]),
      hairs: [-0.5, -0.15, 0.2, 0.55]
        .map((lean, i) => `M${x(tipX)} ${tipY}q${lean * 2} 3 ${lean * thickness * 2} ${5 + (i % 2)}`)
        .join(''),
    };
  }, [side, size, thickness, W, H]);

  return (
    <View pointerEvents="none" style={{ width: W, height: H, alignSelf: 'center' }}>
      <Cord points={points} width={thickness} color={color} hairs={hairs} />
    </View>
  );
}
