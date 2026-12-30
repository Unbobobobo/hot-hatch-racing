export type FrameRate = 30 | 60 | 120

export function frameRates(mobile: boolean): FrameRate[] {
  return mobile ? [30, 60] : [30, 60, 120]
}

// Render deadlines are in milliseconds. Physics still advances in 1/120 s steps.
export class FrameClock {
  private last = 0
  private due = 0
  private sample = 0
  refresh = 0

  start(ms: number): void {
    this.last = ms
    this.due = ms
    this.sample = ms
    this.refresh = 0
  }

  // Preserve the fractional deadline on high-refresh displays. A skipped
  // frame must not discard any of the elapsed simulation time.
  step(ms: number, target: number): number {
    const interval = 1000 / target
    const sample = ms - this.sample
    this.sample = ms
    if (sample > 3 && sample < 28) {
      this.refresh = this.refresh ? this.refresh * .93 + sample * .07 : sample
    }
    if (ms < this.due - .85 || ms <= this.last) return 0
    const dt = (ms - this.last) / 1000
    this.last = ms
    this.due += interval
    if (ms >= this.due - .85) this.due = ms + interval
    return dt
  }
}
