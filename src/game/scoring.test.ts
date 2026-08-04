import { describe, expect, it } from 'vitest'
import { scoreSession } from './scoring.ts'
import type { AnsweredProblem } from './types.ts'

function answered(op: AnsweredProblem['problem']['op'], correct: boolean): AnsweredProblem {
  return {
    problem: { op, a: 2, b: 3, answer: 5, prompt: '2 plus 3' },
    givenAnswer: correct ? 5 : 0,
    correct,
  }
}

describe('scoreSession', () => {
  it('returns zeroed stats for an empty history', () => {
    const score = scoreSession([])
    expect(score).toEqual({
      correct: 0,
      attempted: 0,
      accuracy: 0,
      byOperation: {
        add: { correct: 0, attempted: 0 },
        sub: { correct: 0, attempted: 0 },
        mul: { correct: 0, attempted: 0 },
        div: { correct: 0, attempted: 0 },
      },
    })
  })

  it('counts correct and attempted overall and per operation', () => {
    const history = [
      answered('add', true),
      answered('add', false),
      answered('mul', true),
      answered('mul', true),
    ]
    const score = scoreSession(history)
    expect(score.correct).toBe(3)
    expect(score.attempted).toBe(4)
    expect(score.accuracy).toBeCloseTo(0.75)
    expect(score.byOperation.add).toEqual({ correct: 1, attempted: 2 })
    expect(score.byOperation.mul).toEqual({ correct: 2, attempted: 2 })
    expect(score.byOperation.sub).toEqual({ correct: 0, attempted: 0 })
  })
})
