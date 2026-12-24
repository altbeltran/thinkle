/** Counts hits per key in fixed windows, and forgets every key when a window ends. */
export class RateLimit {
  private counts = new Map<string, number>();
  private windowEnds = 0;

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
  ) {}

  hit(key: string) {
    this.roll();
    this.counts.set(key, (this.counts.get(key) ?? 0) + 1);
  }

  isOver(key: string): boolean {
    this.roll();
    return (this.counts.get(key) ?? 0) >= this.max;
  }

  private roll() {
    const now = Date.now();
    if (now < this.windowEnds) return;
    this.counts.clear();
    this.windowEnds = now + this.windowMs;
  }
}
