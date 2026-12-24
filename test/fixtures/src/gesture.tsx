import { Gesture } from 'react-native-gesture-handler';
import { useRef } from 'react';

export function useDrag() {
  const start = useRef(0);
  return Gesture.Pan().onStart(() => {
    start.current = 1;
  });
}
