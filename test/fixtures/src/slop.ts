import { type User, other } from './user';

export async function load(id: string) {
  const res = await fetch(`/u/${id}`);
  const user = (await res.json()) as User;
  save(user);
  return user!.name;
}
async function save(input: any) {
  try {
    await fetch('/save', { body: input as unknown as string });
  } catch (error) {
    console.log(error);
  }
}
// @ts-ignore
const legacy: number = 'x';
export function pick(kind: 'a' | 'b' | 'c') {
  switch (kind) {
    case 'a':
      return 1;
    case 'b':
      return other;
  }
}
export function guard(user: User) {
  if (user && user.name) {
    return user?.name;
  }
  return '';
}
export function many(a: number, b: number, c: number, d: number, e: number) {
  return a + b + c + d + e;
}
/** @deprecated use pick */
export const oldPick = pick;
