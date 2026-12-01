import { useEffect, useState } from 'react';
import { Animated, Modal, Pressable, Text, View } from 'react-native';
import { cheer, type Sticker } from '../lib/stickers';
import { ChalkButton } from './kit';
import { StickerView } from './Sticker';
import { C, F } from './theme';

/** Full-screen cheer when a set earns stickers. The sticker slaps down onto the screen. */
export function Celebration({ stickers, unit, onClose }: { stickers: Sticker[]; unit: 'lb' | 'kg'; onClose: () => void }) {
  const [slap] = useState(() => new Animated.Value(0));
  const open = stickers.length > 0;
  useEffect(() => {
    if (!open) return;
    slap.setValue(0);
    Animated.spring(slap, { toValue: 1, friction: 5, tension: 120, useNativeDriver: true }).start();
  }, [open, slap]);
  const main = stickers[0];
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: 'rgba(8,8,9,0.92)', justifyContent: 'center', padding: 24 }}>
        {main ? (
          <View style={{ alignItems: 'center', gap: 18 }}>
            <Text style={{ color: C.red, fontFamily: F.display, fontSize: 18, letterSpacing: 2 }}>NEW PERSONAL RECORD</Text>
            <Animated.View style={{ transform: [{ scale: slap.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }], opacity: slap }}>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                {stickers.map((s, i) => (
                  <StickerView key={s.key} kind={s.kind} title={s.title} weight={s.weight} unit={unit} size={stickers.length > 1 ? 140 : 190} tilt={i % 2 ? 7 : -6} />
                ))}
              </View>
            </Animated.View>
            <Text style={{ color: C.ink, fontFamily: F.display, fontSize: 30, textAlign: 'center' }}>{main.subtitle.split(' · ').slice(0, 2).join('  ')}</Text>
            <Text style={{ color: C.chalk, fontFamily: F.bodyMed, fontSize: 17, textAlign: 'center' }}>{cheer(main.key)}</Text>
            <Text style={{ color: C.steel, fontFamily: F.body, fontSize: 13 }}>
              {stickers.length > 1 ? `${stickers.length} stickers added to your book.` : 'Sticker added to your book.'}
            </Text>
            <ChalkButton title="Back to work" onPress={onClose} style={{ alignSelf: 'stretch' }} />
          </View>
        ) : null}
      </Pressable>
    </Modal>
  );
}
