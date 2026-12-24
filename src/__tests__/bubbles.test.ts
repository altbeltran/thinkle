import { describe, expect, it } from '@jest/globals';

import { bubbleLayout } from '@/components/game/bubbleLayout';
import { createRng } from '@/games/rng';

describe('bubble layout', () => {
  // The pond on a small phone in a battle, on a small phone alone, and on a tall phone.
  const PONDS = [
    [280, 218],
    [280, 330],
    [326, 480],
  ];

  it('keeps every bubble inside the pond, apart from the others and big enough to tap', () => {
    for (const [width, height] of PONDS) {
      for (let count = 3; count <= 9; count++) {
        for (let seed = 1; seed <= 40; seed++) {
          const rng = createRng(seed);
          const { size, spots } = bubbleLayout(count, width, height, () => [rng(), rng()]);
          expect(spots).toHaveLength(count);
          expect(size).toBeGreaterThanOrEqual(48);
          spots.forEach((a, i) => {
            expect(a.x).toBeGreaterThanOrEqual(-0.5);
            expect(a.y).toBeGreaterThanOrEqual(-0.5);
            expect(a.x + size).toBeLessThanOrEqual(width + 0.5);
            expect(a.y + size).toBeLessThanOrEqual(height + 0.5);
            // Bubbles are round, so the distance between their middles is what counts.
            for (const b of spots.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(size * 0.9);
          });
        }
      }
    }
  });

  it('shows nothing before the pond is measured', () => {
    expect(bubbleLayout(5, 0, 0)).toEqual({ size: 0, spots: [] });
  });
});
