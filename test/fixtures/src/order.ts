import { gone } from './vendor-setup';

type Status = 'loading' | 'success' | 'error';

export function getLabel(status: Status) {
  switch (status) {
    case 'loading':
      return 'Loading';
    default:
      return 'Unknown';
  }
}

export function early() {
  return 1;
  console.log(2);
}

export const total = (price: number, quantity: string) => price + quantity;
