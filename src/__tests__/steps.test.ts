import { describe, expect, it } from '@jest/globals';

import { stepAt } from '@/components/game/steps';

const moments = Array.from({ length: 241 }, (_, i) => i / 240);

describe('the run in a solo round', () => {
  it('starts at the start, ends at the end and never goes back', () => {
    for (const steps of [2, 3, 6]) {
      const ways = moments.map((go) => stepAt(go, steps).way);
      expect(ways[0]).toBe(0);
      expect(ways.at(-1)).toBeCloseTo(1);
      ways.forEach((way, i) => expect(way).toBeGreaterThanOrEqual(ways[i - 1] ?? 0));
    }
  });

  it('stands on the ground between two steps, and changes feet', () => {
    for (let step = 0; step <= 6; step++) expect(stepAt(step / 6, 6).up).toBeCloseTo(0);
    expect(stepAt(0.5 / 6, 6).up).toBeCloseTo(1);
    expect(stepAt(0.5 / 6, 6).foot).not.toBe(stepAt(1.5 / 6, 6).foot);
  });

  it('goes slowly with a foot on the ground and fast through the air, so that no foot slides', () => {
    const far = (from: number, to: number) => stepAt(to / 6, 6).way - stepAt(from / 6, 6).way;
    expect(far(0.95, 1.05)).toBeLessThan(far(1.45, 1.55) / 2);
  });
});
