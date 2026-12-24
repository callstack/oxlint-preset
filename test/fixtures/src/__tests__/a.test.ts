import { expect, test, vi } from 'vitest';
import { pick } from '../slop';
test.skip('skipped', () => { expect(pick('a')).toBe(1); });
test('no assertion', () => { pick('a'); });
test('conditional', () => { const r = pick('a'); if (r) { expect(r).toBe(1); } vi.fn(); });
