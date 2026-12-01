import { Pressable, StyleSheet, Text, View, type PressableProps, type TextProps, type ViewStyle } from 'react-native';
import { C, F } from './theme';

export function Title({ children, small }: { children: React.ReactNode; small?: string }) {
  return (
    <View>
      {small ? <Text style={s.small}>{small}</Text> : null}
      <Text style={s.title}>{children}</Text>
    </View>
  );
}

export const Label = (p: TextProps) => <Text {...p} style={[s.label, p.style]} />;
export const Num = (p: TextProps) => <Text {...p} style={[s.num, p.style]} />;

/** Chalk-white main button with a red edge. */
export function ChalkButton({ title, style, ...p }: PressableProps & { title: string; style?: ViewStyle }) {
  return (
    <Pressable {...p} style={({ pressed }) => [s.chalk, pressed && { opacity: 0.8 }, style]} accessibilityRole="button">
      <View style={s.edge} />
      <Text style={s.chalkText}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ title, active, ...p }: PressableProps & { title: string; active?: boolean }) {
  return (
    <Pressable {...p} style={({ pressed }) => [s.chip, active && s.chipOn, pressed && { opacity: 0.7 }]} accessibilityRole="button">
      <Text style={[s.chipText, active && { color: '#111' }]}>{title}</Text>
    </Pressable>
  );
}

export function Stamp({ text, size = 15 }: { text: string; size?: number }) {
  return (
    <View style={[s.stamp, { transform: [{ rotate: '-11deg' }] }]}>
      <Text style={[s.stampText, { fontSize: size }]}>{text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  small: { color: C.steel, fontFamily: F.body, fontSize: 13 },
  title: { color: C.ink, fontFamily: F.display, fontSize: 28, textTransform: 'uppercase', lineHeight: 30 },
  label: { color: C.steel, fontFamily: F.bodySemi, fontSize: 12 },
  num: { color: C.ink, fontFamily: F.bold, fontSize: 18, fontVariant: ['tabular-nums'] },
  chalk: { height: 54, borderRadius: 10, backgroundColor: C.chalk, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  edge: { position: 'absolute', left: 0, top: 0, bottom: 0, width: 10, backgroundColor: C.red },
  chalkText: { fontFamily: F.display, fontSize: 21, color: '#111', textTransform: 'uppercase' },
  chip: { borderWidth: 1, borderColor: '#3a3b3f', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, minHeight: 34, justifyContent: 'center' },
  chipOn: { backgroundColor: C.chalk, borderColor: C.chalk },
  chipText: { color: C.ink, fontFamily: F.bodyMed, fontSize: 14 },
  stamp: { borderWidth: 2.5, borderColor: C.red, borderRadius: 4, paddingHorizontal: 6, paddingTop: 2, alignSelf: 'flex-start' },
  stampText: { color: C.red, fontFamily: F.display, letterSpacing: 1 },
  card: { backgroundColor: C.card, borderRadius: 12, padding: 12 },
});
