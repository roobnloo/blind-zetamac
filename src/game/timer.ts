export type NowFn = () => number

export class Timer {
  private intervalId: ReturnType<typeof setInterval> | null = null
  private endAt = 0
  private readonly now: NowFn
  private readonly tickMs: number

  constructor(now: NowFn = Date.now, tickMs = 100) {
    this.now = now
    this.tickMs = tickMs
  }

  start(durationMs: number, onTick: (remainingMs: number) => void, onComplete: () => void): void {
    this.stop()
    this.endAt = this.now() + durationMs

    const tick = (): void => {
      const remaining = this.remainingMs()
      onTick(remaining)
      if (remaining <= 0) {
        this.stop()
        onComplete()
      }
    }

    tick()
    if (this.endAt > this.now()) {
      this.intervalId = setInterval(tick, this.tickMs)
    }
  }

  stop(): void {
    if (this.intervalId !== null) {
      clearInterval(this.intervalId)
      this.intervalId = null
    }
  }

  remainingMs(): number {
    return Math.max(0, this.endAt - this.now())
  }
}
