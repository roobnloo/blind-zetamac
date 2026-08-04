import type { GameConfig } from './types.ts'

// Mirrors zetamac's own defaults: addition + multiplication enabled,
// subtraction + division disabled. Each operation has an independent range
// for its left and right operand, e.g. "(2 to 100) + (2 to 100)". Division's
// ranges apply to the divisor (left) and quotient (right), not the dividend
// (see problemGenerator.ts) — the same shape as multiplication's operands.
export function createDefaultConfig(): GameConfig {
  return {
    durationSeconds: 120,
    operations: { add: true, sub: false, mul: true, div: false },
    ranges: {
      add: { left: { min: 2, max: 100 }, right: { min: 2, max: 100 } },
      sub: { left: { min: 2, max: 100 }, right: { min: 2, max: 100 } },
      mul: { left: { min: 2, max: 12 }, right: { min: 2, max: 100 } },
      div: { left: { min: 2, max: 12 }, right: { min: 2, max: 100 } },
    },
    allowNegative: false,
    speech: { rate: 1, pitch: 1, voiceURI: null },
  }
}
