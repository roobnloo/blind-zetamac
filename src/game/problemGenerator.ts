import type { GameConfig, Operation, OperationRange, Problem } from './types.ts'

export type RandomFn = () => number

const OPERATION_WORDS: Record<Operation, string> = {
  add: 'plus',
  sub: 'minus',
  mul: 'times',
  div: 'divided by',
}

function randomInt(min: number, max: number, rng: RandomFn): number {
  return Math.floor(rng() * (max - min + 1)) + min
}

function randomFromRange(range: OperationRange, rng: RandomFn): number {
  return randomInt(range.min, range.max, rng)
}

function enabledOperations(config: GameConfig): Operation[] {
  return (Object.keys(config.operations) as Operation[]).filter((op) => config.operations[op])
}

function buildProblem(op: Operation, a: number, b: number): Problem {
  const answer =
    op === 'add' ? a + b : op === 'sub' ? a - b : op === 'mul' ? a * b : Math.round(a / b)
  return { op, a, b, answer, prompt: formatSpokenPrompt(op, a, b) }
}

export function formatSpokenPrompt(op: Operation, a: number, b: number): string {
  return `${a} ${OPERATION_WORDS[op]} ${b}`
}

function generateAddition(config: GameConfig, rng: RandomFn): Problem {
  const { left, right } = config.ranges.add
  const a = randomFromRange(left, rng)
  const b = randomFromRange(right, rng)
  return buildProblem('add', a, b)
}

function generateSubtraction(config: GameConfig, rng: RandomFn): Problem {
  const { left, right } = config.ranges.sub
  let a = randomFromRange(left, rng)
  let b = randomFromRange(right, rng)
  if (!config.allowNegative && b > a) {
    ;[a, b] = [b, a]
  }
  return buildProblem('sub', a, b)
}

function generateMultiplication(config: GameConfig, rng: RandomFn): Problem {
  const { left, right } = config.ranges.mul
  const a = randomFromRange(left, rng)
  const b = randomFromRange(right, rng)
  return buildProblem('mul', a, b)
}

function generateDivision(config: GameConfig, rng: RandomFn): Problem {
  // The configured ranges apply to the divisor (left) and quotient (right) —
  // the two operands of the equivalent multiplication, not the dividend —
  // mirroring zetamac's own division config and guaranteeing an integer answer.
  const { left, right } = config.ranges.div
  const divisor = randomFromRange(left, rng)
  const quotient = randomFromRange(right, rng)
  const dividend = divisor * quotient
  return buildProblem('div', dividend, divisor)
}

const GENERATORS: Record<Operation, (config: GameConfig, rng: RandomFn) => Problem> = {
  add: generateAddition,
  sub: generateSubtraction,
  mul: generateMultiplication,
  div: generateDivision,
}

export function generateProblem(config: GameConfig, rng: RandomFn = Math.random): Problem {
  const ops = enabledOperations(config)
  if (ops.length === 0) {
    throw new Error('At least one operation must be enabled')
  }
  const op = ops[randomInt(0, ops.length - 1, rng)]!
  return GENERATORS[op](config, rng)
}
