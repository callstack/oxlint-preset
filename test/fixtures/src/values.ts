enum Size {
  Small = 1,
  Large = 2,
}

class Box {
  constructor() {}
  size = Size.Small;
  read() {
    return this.size;
  }
}

const box = new Box();
export const read = box.read;
export const plain: Box = { size: Size.Large, read: () => Size.Large };
export const isSmall = box.size === 1;
export const label = `size: ${{ size: 1 }}`;
export const numeric = `size: ${1} ${true}`;
export const text = `${'a'.trim()}`;
export const sum = 1 + String(box);
