import { Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { platesPerSide } from '../lib/plates';
import { C, F } from './theme';

const KIND_COLOR: Record<string, string> = { 'rep-pr': C.red, 'e1rm-pr': C.red, level: '#f2c418', 'first-workout': C.chalk };

/** A die-cut vinyl sticker: thick white edge, coloured face, big number, slight tilt. */
export function StickerView({ kind, title, subtitle, weight, size = 150, tilt = -6, unit = 'lb' }: {
  kind: string; title: string; subtitle?: string; weight?: number | null; size?: number; tilt?: number; unit?: 'lb' | 'kg';
}) {
  const face = kind === 'milestone' && weight ? platesPerSide(weight, unit).plates[0]?.color ?? C.red : KIND_COLOR[kind] ?? C.red;
  const dark = face === C.chalk || face === '#f2c418' || face === '#e9e7e2';
  const ink = dark ? '#111' : '#fff';
  const r = size / 2;
  // Scalloped outer edge, like a stamped plate rim.
  const teeth = 24;
  const pts = Array.from({ length: teeth * 2 }, (_, i) => {
    const a = (Math.PI * i) / teeth;
    const rr = i % 2 ? r - 4 : r - 1;
    return `${r + rr * Math.cos(a)},${r + rr * Math.sin(a)}`;
  });
  return (
    <View style={{ width: size, alignItems: 'center', transform: [{ rotate: `${tilt}deg` }] }} accessibilityLabel={`${title} sticker`}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Path d={`M${pts.join('L')}Z`} fill="#f7f5f0" />
          <Circle cx={r} cy={r} r={r - 10} fill={face} />
          <Circle cx={r} cy={r} r={r - 18} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={1.5} strokeDasharray="3 4" />
        </Svg>
        <View style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: size * 0.18 }}>
          {weight ? <Text style={{ color: ink, fontFamily: F.display, fontSize: size * 0.24, lineHeight: size * 0.26 }}>{weight}</Text> : null}
          <Text style={{ color: ink, fontFamily: F.display, fontSize: size * 0.12, textAlign: 'center' }} numberOfLines={2}>{title}</Text>
        </View>
      </View>
      {subtitle ? <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 12, textAlign: 'center', marginTop: 6 }} numberOfLines={2}>{subtitle}</Text> : null}
    </View>
  );
}
