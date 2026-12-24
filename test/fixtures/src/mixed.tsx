import { analytics, chart, timeline } from './vendor';
import { Card } from './card';
import { Chart } from 'charts';
import { useMemo, useRef } from 'react';
import { Text, View, type View as NativeView } from 'nitro-ui-renderer';

const settings = { color: 0xff0000 };
const styles = { title: { color: 0x112233 } };

export function Screen({ onDone }: { onDone: () => void }) {
  const ref = useRef<NativeView>(null);
  const line = useMemo(() => timeline.create(), []);
  const press = () => {
    timeline.animate();
    timeline.animate(1, 'linear', onDone);
    line.animate(1, 'linear', onDone);
    analytics.addOnEventListener(onDone);
    chart.setOptions({ color: 0x445566 });
    ref.current?.animate(1, 'linear', onDone);
  };
  return (
    <View onPress={press} ref={ref}>
      <Chart color={0x778899} settings={settings.color} image={{ sfSymbol: 'star' }} />
      <Text style={styles.title}>Title</Text>
      <Card color={0xaabbcc} />
      <View
        onPress={() => {
          const event = { color: 0x334455 };
          onDone();
          return event;
        }}
      />
    </View>
  );
}
