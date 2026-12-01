import type React from 'react';
import Svg, { Rect } from 'react-native-svg';
import { View } from 'react-native';
import { C } from './theme';

const SEG: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc',
  '5': 'afgcd', '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg',
};

/** Seven-segment red LED readout, like a gym wall clock. */
export function Led({ text, size = 20 }: { text: string; size?: number }) {
  const h = size, w = size * 0.55, t = size * 0.13;
  const rects: React.ReactElement[] = [];
  let x = 0;
  [...text].forEach((ch, i) => {
    if (ch === ':') {
      rects.push(<Rect key={`c${i}a`} x={x + t / 2} y={h * 0.28} width={t} height={t} fill={C.led} />);
      rects.push(<Rect key={`c${i}b`} x={x + t / 2} y={h * 0.64} width={t} height={t} fill={C.led} />);
      x += t * 2.2;
      return;
    }
    const on = SEG[ch] ?? '';
    const P: Record<string, [number, number, number, number]> = {
      a: [x + t, 0, w - 2 * t, t], g: [x + t, h / 2 - t / 2, w - 2 * t, t], d: [x + t, h - t, w - 2 * t, t],
      f: [x, t, t, h / 2 - t], b: [x + w - t, t, t, h / 2 - t], e: [x, h / 2, t, h / 2 - t], c: [x + w - t, h / 2, t, h / 2 - t],
    };
    for (const [k, [a, b, c, d]] of Object.entries(P)) {
      rects.push(<Rect key={`${i}${k}`} x={a} y={b} width={c} height={d} rx={1} fill={on.includes(k) ? C.led : C.ledOff} />);
    }
    x += w + t * 1.4;
  });
  return (
    <View style={{ backgroundColor: '#050505', borderRadius: 6, paddingHorizontal: 7, paddingVertical: 5 }} accessibilityLabel={text}>
      <Svg width={x} height={h}>{rects}</Svg>
    </View>
  );
}

export const mmss = (sec: number) => {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
