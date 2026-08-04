import type { AnsweredProblem, Operation } from './types.ts'

export interface SessionScore {
  correct: number
  attempted: number
  accuracy: number
  byOperation: Record<Operation, { correct: number; attempted: number }>
}

export function scoreSession(history: AnsweredProblem[]): SessionScore {
  const byOperation: Record<Operation, { correct: number; attempted: number }> = {
    add: { correct: 0, attempted: 0 },
    sub: { correct: 0, attempted: 0 },
    mul: { correct: 0, attempted: 0 },
    div: { correct: 0, attempted: 0 },
  }

  let correct = 0
  for (const entry of history) {
    const bucket = byOperation[entry.problem.op]
    bucket.attempted++
    if (entry.correct) {
      bucket.correct++
      correct++
    }
  }

  const attempted = history.length
  return {
    correct,
    attempted,
    accuracy: attempted === 0 ? 0 : correct / attempted,
    byOperation,
  }
}
