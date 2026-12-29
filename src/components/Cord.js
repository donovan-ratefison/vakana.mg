import React, { useMemo } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { cordLayers } from '../beads/cord';

// Draws a silk cord along `points`, in the coordinates of the parent view. It
// takes no room and no touch. `hairs` is the path of the loose fibers.
export default function Cord({ points, width, color, hairs = null }) {
  const { box, layers } = useMemo(() => {
    const pad = width * 2 + (hairs ? 8 : 0);
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const left = Math.min(...xs) - pad;
    const top = Math.min(...ys) - pad;
    return {
      box: { left, top, w: Math.max(...xs) + pad - left, h: Math.max(...ys) + pad - top },
      layers: cordLayers(points, width, color),
    };
  }, [points, width, color, hairs]);

  return (
    <Svg
      pointerEvents="none"
      width={box.w}
      height={box.h}
      viewBox={`${box.left} ${box.top} ${box.w} ${box.h}`}
      style={[styles.cord, { left: box.left, top: box.top }]}
    >
      {hairs ? (
        <Path d={hairs} fill="none" stroke={color} strokeWidth={Math.max(0.6, width * 0.22)} strokeLinecap="round" />
      ) : null}
      {layers.map((layer, i) => (
        <Path
          key={i}
          d={layer.d}
          fill="none"
          stroke={layer.color}
          strokeWidth={layer.width}
          strokeOpacity={layer.opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({ cord: { position: 'absolute' } });
