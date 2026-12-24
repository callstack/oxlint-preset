import { View } from 'react-native';

export const State = ({ isOff, state }: { isOff: boolean; state: { busy: boolean } }) => (
  <View accessibilityState={{ ...state, disabled: isOff }} />
);
