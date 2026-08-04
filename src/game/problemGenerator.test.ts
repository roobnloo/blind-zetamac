import { describe, expect, it } from 'vitest'
import { createDefaultConfig } from './defaultConfig.ts'
import { formatSpokenPrompt, generateProblem, type RandomFn } from './problemGenerator.ts'
import type { GameConfig } from './types.ts'

function onlyOp(op: keyof GameConfig['operations']): GameConfig {
  const config = createDefaultConfig()
  config.operations = { add: false, sub: false, mul: false, div: false }
  config.operations[op] = true
  return config
}

function sequenceRng(values: number[]): RandomFn {
  let i = 0
  return () => values[i++ % values.length]!
}

describe('generateProblem', () => {
  it('throws when no operations are enabled', () => {
    const config = createDefaultConfig()
    config.operations = { add: false, sub: false, mul: false, div: false }
    expect(() => generateProblem(config)).toThrow()
  })

  it('addition: operands stay within range and answer is the sum', () => {
    const config = onlyOp('add')
    config.ranges.add = { left: { min: 2, max: 100 }, right: { min: 2, max: 100 } }
    for (let i = 0; i < 200; i++) {
      const problem = generateProblem(config)
      expect(problem.op).toBe('add')
      expect(problem.a).toBeGreaterThanOrEqual(2)
      expect(problem.a).toBeLessThanOrEqual(100)
      expect(problem.b).toBeGreaterThanOrEqual(2)
      expect(problem.b).toBeLessThanOrEqual(100)
      expect(problem.answer).toBe(problem.a + problem.b)
    }
  })

  it('honors independent left and right ranges', () => {
    const config = onlyOp('mul')
    config.ranges.mul = { left: { min: 2, max: 12 }, right: { min: 50, max: 100 } }
    for (let i = 0; i < 200; i++) {
      const problem = generateProblem(config)
      expect(problem.a).toBeGreaterThanOrEqual(2)
      expect(problem.a).toBeLessThanOrEqual(12)
      expect(problem.b).toBeGreaterThanOrEqual(50)
      expect(problem.b).toBeLessThanOrEqual(100)
    }
  })

  it('multiplication: operands stay within range and answer is the product', () => {
    const config = onlyOp('mul')
    config.ranges.mul = { left: { min: 2, max: 12 }, right: { min: 2, max: 12 } }
    for (let i = 0; i < 200; i++) {
      const problem = generateProblem(config)
      expect(problem.op).toBe('mul')
      expect(problem.a).toBeGreaterThanOrEqual(2)
      expect(problem.a).toBeLessThanOrEqual(12)
      expect(problem.b).toBeGreaterThanOrEqual(2)
      expect(problem.b).toBeLessThanOrEqual(12)
      expect(problem.answer).toBe(problem.a * problem.b)
    }
  })

  it('subtraction: never negative by default and answer is the difference', () => {
    const config = onlyOp('sub')
    config.ranges.sub = { left: { min: 2, max: 100 }, right: { min: 2, max: 100 } }
    for (let i = 0; i < 200; i++) {
      const problem = generateProblem(config)
      expect(problem.op).toBe('sub')
      expect(problem.answer).toBeGreaterThanOrEqual(0)
      expect(problem.answer).toBe(problem.a - problem.b)
    }
  })

  it('subtraction: allows negative answers when configured', () => {
    const config = onlyOp('sub')
    config.allowNegative = true
    // first rng call selects the (only) enabled operation, then a=min, then b=max
    const rng = sequenceRng([0, 0, 0.999999])
    const problem = generateProblem(config, rng)
    expect(problem.a).toBeLessThan(problem.b)
    expect(problem.answer).toBeLessThan(0)
  })

  it('division: answer is always an integer, divisor honors the left range, quotient honors the right range', () => {
    const config = onlyOp('div')
    config.ranges.div = { left: { min: 2, max: 12 }, right: { min: 2, max: 20 } }
    for (let i = 0; i < 200; i++) {
      const problem = generateProblem(config)
      expect(problem.op).toBe('div')
      expect(Number.isInteger(problem.answer)).toBe(true)
      expect(problem.a).toBe(problem.b * problem.answer)
      expect(problem.b).toBeGreaterThanOrEqual(2)
      expect(problem.b).toBeLessThanOrEqual(12)
      expect(problem.answer).toBeGreaterThanOrEqual(2)
      expect(problem.answer).toBeLessThanOrEqual(20)
    }
  })

  it('handles a min===max range deterministically', () => {
    const config = onlyOp('mul')
    config.ranges.mul = { left: { min: 5, max: 5 }, right: { min: 5, max: 5 } }
    const problem = generateProblem(config)
    expect(problem.a).toBe(5)
    expect(problem.b).toBe(5)
    expect(problem.answer).toBe(25)
  })

  it('is deterministic given an injected rng', () => {
    const config = onlyOp('add')
    config.ranges.add = { left: { min: 2, max: 100 }, right: { min: 2, max: 100 } }
    const rng = sequenceRng([0, 0])
    const problem = generateProblem(config, rng)
    expect(problem.a).toBe(2)
    expect(problem.b).toBe(2)
  })

  it('only produces enabled operations', () => {
    const config = createDefaultConfig()
    config.operations = { add: true, sub: false, mul: true, div: false }
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      seen.add(generateProblem(config).op)
    }
    expect(seen).toEqual(new Set(['add', 'mul']))
  })
})

describe('formatSpokenPrompt', () => {
  it('formats each operation in plain words', () => {
    expect(formatSpokenPrompt('add', 3, 4)).toBe('3 plus 4')
    expect(formatSpokenPrompt('sub', 9, 5)).toBe('9 minus 5')
    expect(formatSpokenPrompt('mul', 6, 7)).toBe('6 times 7')
    expect(formatSpokenPrompt('div', 42, 6)).toBe('42 divided by 6')
  })
})
