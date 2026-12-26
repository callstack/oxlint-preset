export function first(): string {
  return String(arguments[0]);
}
export const highest = (values: Array<number>) => Math.max.apply(Math, values);
export class Paths {
  static root() {
    return '/';
  }
}
