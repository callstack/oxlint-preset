import { Pressable, TextInput, View } from 'react-native';

export const Bad = ({ press }: { press: () => void }) => (
  <>
    <Pressable onPress={press} />
    <Pressable accessibilityRole="button" accessibilityTraits="button" />
    <View accessible>
      <View>
        <Pressable accessibilityRole="button" />
      </View>
    </View>
    <View accessibilityRole="buton" />
    <View accessibilityState={{ checked: 'yes' }} />
    <View accessibilityValue={{ max: 2, min: 1 }} />
    <View accessibilityActions={[{ name: 'cut' }]} onAccessibilityAction={press} />
  </>
);

export const Good = ({ isOn, press, ...rest }: { isOn: boolean; press: () => void }) => (
  <>
    <Pressable accessibilityRole="button" onPress={press} />
    <Pressable {...rest} />
    <TextInput accessibilityLabel="Name" />
    <View accessible={isOn}>
      <Pressable accessibilityRole="button" />
    </View>
    <View accessibilityRole="grid" />
    <View accessibilityState={{ checked: 'mixed', disabled: isOn }} />
    <View accessibilityValue={{ max: 2, min: 0, now: 1 }} />
    <View accessibilityValue={{ text: 'Half' }} />
    <View accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={press} />
  </>
);
