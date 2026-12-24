/** One moment of a run: how much of the way is done, how high the student is, and over which foot it leans (-1 or 1). */
export const stepAt = (go: number, steps: number) => {
  'worklet';
  const step = Math.min(steps - 1, Math.floor(go * steps));
  const part = go * steps - step;
  // Quick through the air, and slow while a foot is on the ground
  const glide = 0.35 * part + 0.65 * part * part * (3 - 2 * part);
  return { way: (step + glide) / steps, up: Math.sin(Math.min(1, part) * Math.PI), foot: step % 2 ? 1 : -1 };
};
