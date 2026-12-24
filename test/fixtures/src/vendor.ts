type Animate = (duration?: number, curve?: string, onDone?: () => void) => void;

const animate: Animate = () => {};

export const timeline = { animate, create: () => ({ animate }) };
export const analytics = { addOnEventListener: (_handler: () => void) => {} };
export const chart = { setOptions: (_options: { color: number }) => {} };
