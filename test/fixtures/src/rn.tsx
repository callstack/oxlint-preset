import { useState } from 'react';
import { Dimensions, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
const { width } = Dimensions.get('window');
const styles = StyleSheet.create({ box: { width, backgroundColor: '#ff0000' }, unused: { flex: 1 } });
export function Screen({ items, count }: { items: Array<string>; count: number }) {
  const [y, setY] = useState(0);
  return (
    <ScrollView onScroll={(event) => { setY(event.nativeEvent.contentOffset.y); }}>
      <View style={styles.box}>hello {y}</View>
      {count && <Text>{count}</Text>}
      <TouchableOpacity onPress={() => { setY(0); }}><Text>Tap</Text></TouchableOpacity>
      {items.map((item) => <Text key={item}>{item}</Text>)}
    </ScrollView>
  );
}
