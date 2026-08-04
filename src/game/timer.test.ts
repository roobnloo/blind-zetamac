import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Timer } from './timer.ts'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('Timer', () => {
  it('ticks with decreasing remaining time and completes exactly once at the boundary', () => {
    const timer = new Timer()
    const ticks: number[] = []
    let completedCount = 0

    timer.start(
      1000,
      (remaining) => ticks.push(remaining),
      () => completedCount++,
    )

    expect(ticks[0]).toBe(1000)

    vi.advanceTimersByTime(500)
    expect(ticks.at(-1)).toBe(500)
    expect(completedCount).toBe(0)

    vi.advanceTimersByTime(500)
    expect(ticks.at(-1)).toBe(0)
    expect(completedCount).toBe(1)

    // no further ticks fire once complete
    vi.advanceTimersByTime(1000)
    expect(completedCount).toBe(1)
  })

  it('does not drift when advanced in one large jump past the duration', () => {
    const timer = new Timer()
    let completedCount = 0
    let lastRemaining = -1

    timer.start(
      60_000,
      (remaining) => (lastRemaining = remaining),
      () => completedCount++,
    )

    vi.advanceTimersByTime(1_000_000)
    expect(lastRemaining).toBe(0)
    expect(completedCount).toBe(1)
  })

  it('stop() halts ticking before completion', () => {
    const timer = new Timer()
    let completedCount = 0
    const ticks: number[] = []

    timer.start(
      1000,
      (remaining) => ticks.push(remaining),
      () => completedCount++,
    )
    vi.advanceTimersByTime(300)
    timer.stop()
    vi.advanceTimersByTime(1000)

    expect(completedCount).toBe(0)
    expect(ticks.at(-1)).toBeGreaterThan(0)
  })

  it('remainingMs reflects time left without ticking', () => {
    const timer = new Timer()
    timer.start(
      2000,
      () => {},
      () => {},
    )
    vi.advanceTimersByTime(700)
    expect(timer.remainingMs()).toBe(1300)
  })
})
