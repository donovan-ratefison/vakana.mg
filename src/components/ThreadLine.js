import React, { useMemo, useState } from 'react';
import { View } from 'react-native';
import Cord from './Cord';
import { hang } from '../beads/cord';

// A piece of the cord, `height` thick, in a box of `width` × `height`. `sag` is
// the depth of its middle under the box (negative: above): 0 inside a bead,
// slack(width) between two beads. `vertical`: the piece goes down, and `height`
// is its length and `width` its thickness.
//
// `flex` can replace `width`: onLayout then gives the real width.
export default function ThreadLine({ width, height, flex, color, sag = 0, vertical = false, style }) {
  const [measured, setMeasured] = useState(0);
  const isNumber = typeof width === 'number' && Number.isFinite(width);
  const length = isNumber ? width : measured;
  const points = useMemo(
    () =>
      vertical
        ? [[width / 2, 0], [width / 2, height]]
        : length > 0
          ? hang(0, length, height / 2, sag)
          : null,
    [vertical, width, height, length, sag]
  );

  return (
    <View
      pointerEvents="none"
      onLayout={isNumber ? undefined : (e) => setMeasured(e.nativeEvent.layout.width)}
      style={[{ width, height, flex, alignSelf: 'center' }, style]}
    >
      {points ? <Cord points={points} width={vertical ? width : height} color={color} /> : null}
    </View>
  );
}
