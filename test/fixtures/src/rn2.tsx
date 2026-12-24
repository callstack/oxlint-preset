import { Dimensions, Pressable, Text, View } from 'react-native';
export function Size() {
  const { width } = Dimensions.get('window');
  return <Pressable onPress={() => {}}><Text>{width}</Text></Pressable>;
}
export const Shadow = () => <View style={{ shadowColor: 'black', shadowOpacity: 1, flex: 1 }} />;
