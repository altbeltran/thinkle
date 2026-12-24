export interface BubbleSpot {
  /** Top left corner of the bubble. */
  x: number;
  y: number;
}

/** The biggest a bubble gets, however much water there is. */
const MAX_SIZE = 112;

/**
 * Spreads bubbles over the water as big as they fit, in loose rows. `wobble` moves each one a
 * little off its place (two numbers from 0 to 1 per bubble), but never into its neighbor.
 */
export function bubbleLayout(
  count: number,
  width: number,
  height: number,
  wobble: (index: number) => [number, number] = () => [0.5, 0.5],
): { size: number; spots: BubbleSpot[] } {
  if (count === 0 || width <= 0 || height <= 0) return { size: 0, spots: [] };
  let columns = 1;
  let cell = 0;
  for (let c = 1; c <= count; c++) {
    const fit = Math.min(width / c, height / Math.ceil(count / c));
    if (fit > cell) {
      cell = fit;
      columns = c;
    }
  }
  const size = Math.round(Math.min(cell * 0.9, MAX_SIZE));
  const rows = Math.ceil(count / columns);
  const cellHeight = height / rows;
  const spots = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = row === rows - 1 ? count - row * columns : columns;
    const cellWidth = width / inRow;
    const [wx, wy] = wobble(i);
    // A lone bubble in a wide row stays near the middle instead of drifting to an edge.
    const roomX = Math.min(cellWidth - size, size * 0.6);
    return {
      x: cellWidth * (i - row * columns) + (cellWidth - size) / 2 + (wx - 0.5) * roomX,
      y: cellHeight * row + wy * (cellHeight - size),
    };
  });
  return { size, spots };
}
