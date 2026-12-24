import { useEffect, useMemo } from 'react';
import { Animated } from 'react-native-reanimated';
import { useRoute } from '@react-navigation/core';
import QuickCrypto from 'react-native-quick-crypto';
import { Application, AnimationCurve, Image, Platform, Text, View } from 'nitro-ui-renderer';

const { NITRO_PUBLIC_API_URL, NODE_ENV } = process.env;
export const url = process.env.NITRO_PUBLIC_API_URL;
export const byName = (name: string) => process.env[`NITRO_PUBLIC_${name}`];
export const used = [Animated, useRoute, QuickCrypto, NITRO_PUBLIC_API_URL, NODE_ENV];

export function shrink(view: View) {
  view.animate(0.15, AnimationCurve.Linear, () => view.setScale(1, 1, 1));
  view.animate(0.15, AnimationCurve.Linear, () => view.setScale(1, 1, 1)).startAnimation();
}

export function Badge({ count, isOn }: { count: number; isOn: boolean }) {
  const palette = useMemo(() => ({ borderColor: isOn ? 0x00ff00 : 0x00ff00ff }), [isOn]);
  useEffect(() => {
    Application.addOnStateChangedListener(() => {});
  }, []);
  useEffect(() => {
    const subscription = Application.addOnStateChangedListener(() => {});
    return subscription.remove;
  }, []);
  return (
    <View style={{ background: 0xff0000, ...palette }}>
      {count && <Text color={0xff0000ff}>{String(count)}</Text>}
      New
      <Image image={{ sfSymbol: 'star.fill' }} style={{ tintColor: '#ff0000' }} />
      <Image
        image={Platform.select({ ios: { sfSymbol: 'star' }, android: { materialSymbol: 'star' } })}
      />
    </View>
  );
}
