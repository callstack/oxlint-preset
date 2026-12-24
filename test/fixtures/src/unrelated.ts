import { analytics, timeline } from './vendor';

export const settings = { color: 0xff0000 };

export function track() {
  timeline.animate();
  analytics.addOnEventListener(() => {});
}
